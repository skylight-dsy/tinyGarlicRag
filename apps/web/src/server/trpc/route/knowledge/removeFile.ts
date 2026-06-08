import { EntityManager } from "@mikro-orm/core";
import { TRPCError } from "@trpc/server";
import { KnowledgeBase, PublishStatus } from "src/server/db/entities/knowledgeBase";
import { AuditStatus, AuditTriggerReason, KnowledgeBaseAudit } from "src/server/db/entities/KnowledgeBaseAudit";
import { libraryAdminAuthProcedure } from "src/server/trpc/procedure/base";
import {
  AuditDocument,
  AuditSnapshot,
  parseSnapshot,
  serializeSnapshot,
} from "src/server/utils/auditFields";
import { fetchKbDocuments } from "src/server/utils/fetchKbDocuments";
import { disableDocument, removeDocument } from "src/server/utils/ragflowDocs";
import { forkEntityManager } from "src/utils/getOrm";
import { z } from "zod";

function ensureDocInBaseline(
  docs: AuditDocument[],
  docId: string,
  docName: string,
): AuditDocument[] {
  if (docs.some((d) => d.id === docId)) return docs;
  return [...docs, { id: docId, name: docName }];
}

export const deleteKnowledgeBaseDocument = libraryAdminAuthProcedure
  .meta({
    openapi: {
      method: "POST",
      path: "/knowledge-base/delete-document",
      tags: ["knowledge-base"],
      summary: "删除指定智能体中的文件",
    },
  })
  .input(
    z.object({
      doc_id: z.string().min(1, "文档ID不能为空"),
      // 可选：本地 KB id —— 已发布 KB 走审核延迟删除；不传则按草稿态直删（兼容旧调用方）
      kbLocalId: z.number().optional(),
      docName: z.string().optional(),
    }),
  )
  .mutation(async ({ input, ctx: { user } }) => {
    const em: EntityManager = await forkEntityManager();

    let knowledgeBase: KnowledgeBase | null = null;
    if (input.kbLocalId !== undefined) {
      knowledgeBase = await em.findOne(KnowledgeBase, { id: input.kbLocalId });
    }

    if (knowledgeBase?.publishStatus === PublishStatus.BANNED) {
      throw new TRPCError({ code: "FORBIDDEN", message: "该智能体已被永久封禁，无法删除文件" });
    }

    // 已发布 KB：不直接 rm，先 disable + 记入审核的 afterSnapshot
    if (knowledgeBase?.publishStatus === PublishStatus.PUBLISHED) {
      const disableRes = await disableDocument(input.doc_id);
      if (!disableRes.success) {
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: `禁用文档失败：${disableRes.error ?? "未知错误"}`,
        });
      }

      const publishedSnap = parseSnapshot(knowledgeBase.publishedSnapshot);
      const remoteDocs = await fetchKbDocuments(knowledgeBase.knowledgeBaseId);
      const snapshotDocs: AuditDocument[] = publishedSnap?.documents ?? [];
      const docName = input.docName
        ?? snapshotDocs.find((d) => d.id === input.doc_id)?.name
        ?? remoteDocs?.find((d) => d.id === input.doc_id)?.name
        ?? "未知文件";
      const baselineDocs: AuditDocument[] = ensureDocInBaseline(
        remoteDocs ?? snapshotDocs,
        input.doc_id,
        docName,
      );

      const existing = await em.findOne(KnowledgeBaseAudit, {
        knowledgeBaseId: knowledgeBase.id,
        status: AuditStatus.PENDING,
      });

      if (existing) {
        const existingBefore = parseSnapshot(existing.beforeSnapshot)
          ?? publishedSnap
          ?? { documents: baselineDocs };
        const existingAfter = parseSnapshot(existing.afterSnapshot)
          ?? publishedSnap
          ?? { documents: baselineDocs };
        const beforeDocs = ensureDocInBaseline(
          existingBefore.documents ?? baselineDocs,
          input.doc_id,
          docName,
        );
        const existingDocs = ensureDocInBaseline(
          existingAfter.documents ?? baselineDocs,
          input.doc_id,
          docName,
        );
        const remaining = existingDocs.filter((d) => d.id !== input.doc_id);
        existing.beforeSnapshot = serializeSnapshot({ ...existingBefore, documents: beforeDocs });
        existing.afterSnapshot = serializeSnapshot({ ...existingAfter, documents: remaining });
        existing.updateTime = new Date();
        existing.remark = (existing.remark ?? "")
          + (existing.remark ? "；" : "")
          + `删除文件：${docName}`;
        await em.persistAndFlush(existing);
        return { status: "pending", needAudit: true, auditId: existing.id };
      }

      const beforeSnap: AuditSnapshot = { ...(publishedSnap ?? {}), documents: baselineDocs };
      const afterSnap: AuditSnapshot = {
        ...beforeSnap,
        documents: baselineDocs.filter((d) => d.id !== input.doc_id),
      };

      const audit = new KnowledgeBaseAudit({
        knowledgeBaseId: knowledgeBase.id,
        applicantId: user.id,
        status: AuditStatus.PENDING,
        remark: `删除数据集文件：${docName}`,
        triggerReason: AuditTriggerReason.UPDATE,
        beforeSnapshot: serializeSnapshot(beforeSnap),
        afterSnapshot: serializeSnapshot(afterSnap),
      });
      await em.persistAndFlush(audit);
      return { status: "pending", needAudit: true, auditId: audit.id };
    }

    // 草稿/已下架/无 KB 信息：走原直删路径
    const rmRes = await removeDocument(input.doc_id);
    if (!rmRes.success) {
      throw new TRPCError({
        code: "INTERNAL_SERVER_ERROR",
        message: `远程删除请求失败: ${rmRes.error ?? "未知错误"}`,
      });
    }
    return { status: "success", needAudit: false, data: true as const };
  });
