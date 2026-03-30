// src/server/trpc/routes/knowledgeAudit/getAuditCounts.ts
import { EntityManager } from "@mikro-orm/core";
import { AuditStatus,KnowledgeBaseAudit } from "src/server/db/entities/KnowledgeBaseAudit";
import { adminAuthProcedure } from "src/server/trpc/procedure/base";
import { forkEntityManager } from "src/utils/getOrm";
import { z } from "zod";

// 定义响应模式
export const GetAuditCountsResponseSchema = z.object({
  status: z.string(),
  pending: z.number(),
  approved: z.number(),
  rejected: z.number(),
  cancelled: z.number(),
  total: z.number(),
});

export const getAuditCounts = adminAuthProcedure
  .meta({
    openapi: {
      method: "GET",
      path: "/knowledgeAudit/counts",
      tags: ["knowledgeAudit"],
      summary: "获取各审核状态数量",
    },
  })
  .input(z.void())
  .output(GetAuditCountsResponseSchema)
  .query(async ({ ctx: { user: _user } }) => {
    const em: EntityManager = await forkEntityManager();

    // 查询所有审核记录，对 PENDING 按 knowledgeBaseId 去重后统计
    const allAudits = await em.find(KnowledgeBaseAudit, {}, {
      fields: ["id", "knowledgeBaseId", "status"],
      orderBy: { createTime: "DESC" },
    });

    const seenPendingKbIds = new Set<number>();
    const deduped = allAudits.filter((a) => {
      if (a.status !== AuditStatus.PENDING) return true;
      if (seenPendingKbIds.has(a.knowledgeBaseId)) return false;
      seenPendingKbIds.add(a.knowledgeBaseId);
      return true;
    });

    const pending = deduped.filter((a) => a.status === AuditStatus.PENDING).length;
    const approved = deduped.filter((a) => a.status === AuditStatus.APPROVED).length;
    const rejected = deduped.filter((a) => a.status === AuditStatus.REJECTED).length;
    const cancelled = deduped.filter((a) => a.status === AuditStatus.CANCELLED).length;
    const total = deduped.length;

    return {
      status: "success",
      pending,
      approved,
      rejected,
      cancelled,
      total,
    };
  });
