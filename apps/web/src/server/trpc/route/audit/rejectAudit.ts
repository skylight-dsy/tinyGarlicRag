// src/server/trpc/routes/knowledgeAudit/rejectAudit.ts
import { EntityManager } from "@mikro-orm/core";
import { TRPCError } from "@trpc/server";
import { KnowledgeBase } from "src/server/db/entities/knowledgeBase";
import { AuditStatus, KnowledgeBaseAudit } from "src/server/db/entities/KnowledgeBaseAudit";
import { adminAuthProcedure } from "src/server/trpc/procedure/base";
import { diffDocuments, parseSnapshot } from "src/server/utils/auditFields";
import { batchOp, enableDocument, removeDocument } from "src/server/utils/ragflowDocs";
import { forkEntityManager } from "src/utils/getOrm";
import { z } from "zod";

export const RejectAuditSchema = z.object({
  id: z.number(),
  rejectReason: z.string().min(1, "拒绝原因不能为空").max(500, "拒绝原因不能超过500字"),
});

export const RejectAuditResponseSchema = z.object({
  status: z.string(),
  message: z.string(),
});

export const rejectAudit = adminAuthProcedure
  .meta({
    openapi: {
      method: "POST",
      path: "/knowledgeAudit/reject",
      tags: ["knowledgeAudit"],
      summary: "审核拒绝智能体",
    },
  })
  .input(RejectAuditSchema)
  .output(RejectAuditResponseSchema)
  .mutation(async ({ input, ctx: { user } }) => {
    const em: EntityManager = await forkEntityManager();

    const audit = await em.findOne(KnowledgeBaseAudit, { id: input.id });
    if (!audit) {
      throw new TRPCError({ code: "NOT_FOUND", message: "审核记录未找到" });
    }

    if (audit.status !== AuditStatus.PENDING) {
      throw new TRPCError({ code: "BAD_REQUEST", message: "该记录已被处理" });
    }

    const now = new Date();
    audit.status = AuditStatus.REJECTED;
    audit.auditorId = user.id;
    audit.auditTime = now;
    audit.rejectReason = input.rejectReason;

    // 在 KB 上留痕（banner 显示用）；不动 publishStatus —— 线上版本继续可用
    const knowledgeBase = await em.findOne(KnowledgeBase, { id: audit.knowledgeBaseId });
    if (knowledgeBase) {
      knowledgeBase.lastRejectReason = input.rejectReason;
      knowledgeBase.lastRejectTime = now;
    }

    await em.flush();

    // ========== 回滚数据集 diff ==========
    // 驳回时：新上传的文档需 rm（清理孤儿），标记删除的文档需 enable 恢复。
    const beforeSnapshot = parseSnapshot(audit.beforeSnapshot);
    const afterSnapshot = parseSnapshot(audit.afterSnapshot);
    if (beforeSnapshot || afterSnapshot) {
      const { added, removed } = diffDocuments(beforeSnapshot?.documents, afterSnapshot?.documents);
      if (added.length > 0) {
        const r = await batchOp(added.map((d) => d.id), removeDocument);
        if (r.failed.length > 0) {
          console.warn(`驳回清理新上传文档失败: ${r.failed.join(", ")}`);
        }
      }
      if (removed.length > 0) {
        const r = await batchOp(removed.map((d) => d.id), enableDocument);
        if (r.failed.length > 0) {
          console.warn(`驳回恢复待删文档启用状态失败: ${r.failed.join(", ")}`);
        }
      }
    }

    return {
      status: "success",
      message: "审核已驳回",
    };
  });
