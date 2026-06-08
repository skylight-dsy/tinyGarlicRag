import { EntityManager } from "@mikro-orm/core";
import { TRPCError } from "@trpc/server";
import crypto from "crypto";
import FormData from "form-data";
import fs from "fs";
import fetch from "node-fetch";
import path from "path";
import { KnowledgeBase, PublishStatus } from "src/server/db/entities/knowledgeBase";
import { AuditStatus, AuditTriggerReason, KnowledgeBaseAudit } from "src/server/db/entities/KnowledgeBaseAudit";
import { UnansweredQuestion } from "src/server/db/entities/noAnswerQuestion";
import { User } from "src/server/db/entities/user";
import { UserConversations } from "src/server/db/entities/userConversations";
import { libraryAdminAuthProcedure } from "src/server/trpc/procedure/base";
import { AuditDocument, AuditSnapshot, parseSnapshot, serializeSnapshot } from "src/server/utils/auditFields";
import { batchOp, disableDocument, enableDocument } from "src/server/utils/ragflowDocs";
import { forkEntityManager } from "src/utils/getOrm";
import { z } from "zod";

export const ImportExpertAnswerSchema = z.object({
  kbName: z.string().min(1, "智能体名称不能为空"),
  data: z.array(z.object({
    question: z.string(),
    expertAnswer: z.string().optional(),
    isAnswered: z.string(), // "已回答" 或 "未回答"
    userName: z.string().optional(),
    answer: z.string().optional(),
    questionId: z.number(),
    source: z.string().optional(),
  })),
});

export const ImportExpertAnswerResponseSchema = z.object({
  status: z.string(),
  success: z.boolean(),
  message: z.string(),
  failedRows: z.array(z.object({
    question: z.string().optional(),
    rowIndex: z.number(),
    reason: z.string(),
  })),
});

interface RemoteUploadResponse {
  data: { id: string; location?: string; name?: string; original_filename?: string; filename?: string } | {
    id: string;
    location?: string;
    name?: string;
    original_filename?: string;
    filename?: string;
  }[];
  retcode: number;
  retmsg: string;
}


function buildQAChunk(data: { question: string; expertAnswer: string }[]): string {
  return data
    .map(
      (item, idx) =>
        `问题${idx + 1}: ${item.question}\n\n答案${idx + 1}: ${item.expertAnswer}\n`,
    )
    .join("\n");
}

function extractUploadedDocs(output: RemoteUploadResponse): AuditDocument[] {
  const data = Array.isArray(output.data) ? output.data : [output.data];
  return data
    .map((d) => {
      const id = d?.id;
      const name = d?.name || d?.original_filename || d?.filename || d?.location || "批量专家导入文件";
      return id ? { id, name } : null;
    })
    .filter((d: AuditDocument | null): d is AuditDocument => d !== null);
}

function mergeDocs(base: AuditDocument[], add: AuditDocument[]): AuditDocument[] {
  const map = new Map<string, AuditDocument>();
  for (const d of base) map.set(d.id, d);
  for (const d of add) map.set(d.id, d);
  return [...map.values()];
}

async function recordImportAudit(
  em: EntityManager,
  knowledgeBase: KnowledgeBase,
  applicantId: number,
  uploadedDocs: AuditDocument[],
): Promise<number | undefined> {
  if (uploadedDocs.length === 0) return undefined;

  const publishedSnap: AuditSnapshot | null = parseSnapshot(knowledgeBase.publishedSnapshot);
  const baselineDocs = publishedSnap?.documents ?? [];
  const names = uploadedDocs.map((d) => d.name).join("、");

  const existing = await em.findOne(KnowledgeBaseAudit, {
    knowledgeBaseId: knowledgeBase.id,
    status: AuditStatus.PENDING,
  });

  if (existing) {
    const existingAfter = parseSnapshot(existing.afterSnapshot)
      ?? publishedSnap
      ?? { documents: baselineDocs };
    existing.afterSnapshot = serializeSnapshot({
      ...existingAfter,
      documents: mergeDocs(existingAfter.documents ?? baselineDocs, uploadedDocs),
    });
    existing.updateTime = new Date();
    existing.remark = (existing.remark ?? "")
      + (existing.remark ? "；" : "")
      + `批量导入专家答复文件：${names}`;
    await em.persistAndFlush(existing);
    return existing.id;
  }

  const beforeSnap: AuditSnapshot = publishedSnap ?? { documents: baselineDocs };
  const afterSnap: AuditSnapshot = {
    ...beforeSnap,
    documents: mergeDocs(baselineDocs, uploadedDocs),
  };

  const audit = new KnowledgeBaseAudit({
    knowledgeBaseId: knowledgeBase.id,
    applicantId,
    status: AuditStatus.PENDING,
    remark: `批量导入专家答复文件：${names}`,
    triggerReason: AuditTriggerReason.UPDATE,
    beforeSnapshot: serializeSnapshot(beforeSnap),
    afterSnapshot: serializeSnapshot(afterSnap),
  });
  await em.persistAndFlush(audit);
  return audit.id;
}

export const importExpertAnswers = libraryAdminAuthProcedure
  .meta({
    openapi: {
      method: "POST",
      path: "/answer/import-expert",
      tags: ["answer"],
      summary: "批量导入专家回复",
    },
  })
  .input(ImportExpertAnswerSchema)
  .output(ImportExpertAnswerResponseSchema)
  .mutation(async ({ input, ctx: { user } }) => {
    const em: EntityManager = await forkEntityManager();
    const { kbName, data } = input;

    // 查找智能体
    const knowledgeBase = await em.findOne(KnowledgeBase, { name: kbName });
    if (!knowledgeBase) {
      throw new TRPCError({
        code: "INTERNAL_SERVER_ERROR",
        message: "未找到对应的智能体",
      });
    }
    const findUser = await em.findOne(User, { id: user.id });
    if (!findUser) {
      throw new TRPCError({ code: "UNAUTHORIZED", message: "用户未登录" });
    }
    if (knowledgeBase.publishStatus === PublishStatus.BANNED) {
      throw new TRPCError({ code: "FORBIDDEN", message: "该智能体已被永久封禁，无法导入专家答复" });
    }
    const needAudit = knowledgeBase.publishStatus === PublishStatus.PUBLISHED;
    const failedRows: { question?: string; rowIndex: number; reason: string }[] = [];
    const successQA: { question: string; expertAnswer: string }[] = [];
    for (let i = 0; i < data.length; i++) {
      const row = data[i];
      const question = row.question;
      const expertAnswer = row.expertAnswer ?? "";
      const isAnswered = row.isAnswered === "已回答";
      const answer = row.answer ?? "";
      const id = row.questionId;
      const source = row.source;

      // 校验
      if (!id) {
        failedRows.push({ question, rowIndex: i + 2, reason: "问题id为空" });
        continue;
      }
      if (!expertAnswer) {
        failedRows.push({ question, rowIndex: i + 2, reason: "专家回复为空" });
        continue;
      }

      // 查找对应问题ID的记录（优先按导出时的来源匹配，兼容旧导出文件无 source 字段的情况）
      let uc: UserConversations | null = null;
      let uq: UnansweredQuestion | null = null;
      if (source === "mentionedQuestion") {
        uc = await em.findOne(UserConversations, { id, knowledgeBase });
      } else if (source === "noAnswer") {
        uq = await em.findOne(UnansweredQuestion, { id, knowledgeBase });
      } else {
        uc = await em.findOne(UserConversations, { id, knowledgeBase });
        uq = await em.findOne(UnansweredQuestion, { id, knowledgeBase });
      }

      let updated = false;

      // 已回答表
      if (uc) {
        if (!needAudit) {
          uc.expertAnswer = expertAnswer;
          uc.createTime = new Date();
          uc.isProcessed = true;
          em.persist(uc);
        }
        updated = true;
      }
      // 未回答表
      if (uq) {
        if (!needAudit) {
          uq.expertAnswer = expertAnswer;
          uq.createdAt = new Date();
          uq.isProcessed = true;
          em.persist(uq);
        }
        updated = true;
      }

      if (updated) {
        successQA.push({ question, expertAnswer });
        continue;
      }

      // 没有找到问题记录则新建，并直接标记为已处理
      if (!uc && !uq) {
        if (needAudit) {
          successQA.push({ question, expertAnswer });
          continue;
        }
        if (isAnswered) {
          const uc = new UserConversations({
            user: findUser,
            knowledgeBase,
            question,
            answer,
            expertAnswer,
            conversationId: `import_${Date.now()}_${i}`,
            isProcessed: true,
          });
          em.persist(uc);
          successQA.push({ question, expertAnswer });
        } else {
          const uq = new UnansweredQuestion({
            user: findUser,
            question,
            knowledgeBase,
            expertAnswer,
            isProcessed: true,
          });
          em.persist(uq);
          successQA.push({ question, expertAnswer });
        }
      }
    }

    await em.flush();

    // --- 生成QA文件并上传 ---
    if (successQA.length > 0) {
      const qaChunk = buildQAChunk(successQA);

      // 生成唯一文件名
      const utcDate = new Date();
      const beijingDate = new Date(utcDate.getTime() + 8 * 60 * 60 * 1000);
      const timeString = beijingDate.toISOString().replace(/[:-]|\.\d{3}|[TZ]/g, "");
      const hash = crypto.createHash("md5").update(qaChunk).digest("hex").slice(0, 8);
      const fileName = `批量专家导入-${hash}-${timeString}.txt`;
      const filePath = path.join("/tmp", fileName);

      fs.writeFileSync(filePath, qaChunk, { encoding: "utf-8" });
      const fileBuffer = fs.readFileSync(filePath);

      const formData = new FormData();
      formData.append("file", fileBuffer, fileName);
      formData.append("kb_id", knowledgeBase.knowledgeBaseId);
      formData.append("run", 1);

      const headers = {
        Authorization: "Bearer ragflow-NlYWJiYzk2YzY4NDExZWY4NjNhMDA1MD",
        ...formData.getHeaders(),
      };

      const remoteResponse = await fetch(process.env.REMOTE_URL + "/v1/api/document/upload", {
        method: "POST",
        headers: headers,
        body: formData,
      });

      const uploadData = await remoteResponse.json() as RemoteUploadResponse;
      if (uploadData.retcode !== 0) {
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: `批量QA文件上传失败: ${uploadData.retmsg}`,
        });
      }
      const uploadedDocs = extractUploadedDocs(uploadData);
      if (uploadedDocs.length > 0) {
        if (needAudit) {
          const disableResult = await batchOp(uploadedDocs.map((doc) => doc.id), disableDocument);
          if (disableResult.failed.length > 0) {
            console.warn(`批量QA文件禁用失败: ${disableResult.failed.join(",")}`);
          }
          await recordImportAudit(em, knowledgeBase, user.id, uploadedDocs);
        } else {
          const enableResult = await batchOp(uploadedDocs.map((doc) => doc.id), enableDocument);
          if (enableResult.failed.length > 0) {
            throw new TRPCError({
              code: "INTERNAL_SERVER_ERROR",
              message: `批量QA文件启用失败: ${enableResult.failed.join(",")}`,
            });
          }
        }
      }
      fs.rmSync(filePath, { force: true });
    }

    return {
      status: "success",
      success: failedRows.length === 0,
      message: failedRows.length === 0
        ? needAudit
          ? "导入成功，已提交审核，审核通过前文件保持禁用且问题状态不变"
          : "全部导入成功"
        : `部分导入失败，共 ${failedRows.length} 行异常`,
      failedRows,
    };
  });
