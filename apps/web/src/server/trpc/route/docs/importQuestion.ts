import { EntityManager } from "@mikro-orm/core";
import { TRPCError } from "@trpc/server";
import crypto from "crypto";
import FormData from "form-data";
import fs from "fs";
import fetch from "node-fetch";
import path from "path";
import { KnowledgeBase } from "src/server/db/entities/knowledgeBase";
import { UnansweredQuestion } from "src/server/db/entities/noAnswerQuestion";
import { User } from "src/server/db/entities/user";
import { UserConversations } from "src/server/db/entities/userConversations";
import { libraryAdminAuthProcedure } from "src/server/trpc/procedure/base";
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
  data: { id: string; location: string };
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
    const failedRows: { question?: string; rowIndex: number; reason: string }[] = [];
    const successQA: { question: string; expertAnswer: string }[] = [];
    for (let i = 0; i < data.length; i++) {
      const row = data[i];
      const question = row.question;
      const expertAnswer = row.expertAnswer ?? "";
      const isAnswered = row.isAnswered === "已回答";
      const answer = row.answer ?? "";
      const id = row.questionId;
      const isProcessed = expertAnswer === "" || expertAnswer === "/" ? false : true;

      // 校验
      if (!id) {
        failedRows.push({ question, rowIndex: i + 2, reason: "问题id为空" });
        continue;
      }
      if (!expertAnswer) {
        failedRows.push({ question, rowIndex: i + 2, reason: "专家回复为空" });
        continue;
      }

      // 查找对应问题ID的记录（已回答和未回答）
      const uc = await em.findOne(UserConversations, { id, knowledgeBase });
      const uq = await em.findOne(UnansweredQuestion, { id, knowledgeBase });

      let updated = false;

      // 已回答表
      if (uc && uc.expertAnswer !== expertAnswer) {
        uc.expertAnswer = expertAnswer;
        uc.createTime = new Date();
        uc.isProcessed = isProcessed;
        em.persist(uc);
        updated = true;
      }
      // 未回答表
      if (uq && uq.expertAnswer !== expertAnswer) {
        uq.expertAnswer = expertAnswer;
        uq.createdAt = new Date();
        uq.isProcessed = isProcessed;
        em.persist(uq);
        updated = true;
      }

      if (updated) {
        successQA.push({ question, expertAnswer });
        continue;
      }

      // 没有找到问题记录则新建
      if (!uc && !uq) {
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
    }

    return {
      status: "success",
      success: failedRows.length === 0,
      message: failedRows.length === 0 ? "全部导入成功" : `部分导入失败，共 ${failedRows.length} 行异常`,
      failedRows,
    };
  });
