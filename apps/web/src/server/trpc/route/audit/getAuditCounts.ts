// src/server/trpc/routes/knowledgeAudit/getAuditCounts.ts
import { EntityManager } from "@mikro-orm/core";
import { TRPCError } from "@trpc/server";
import { AuditStatus,KnowledgeBaseAudit } from "src/server/db/entities/KnowledgeBaseAudit";
import { Role,User } from "src/server/db/entities/user";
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
  .query(async ({ ctx: { user } }) => {
    const em: EntityManager = await forkEntityManager();

    // 查询各状态数量
    const pending = await em.count(KnowledgeBaseAudit, { status: AuditStatus.PENDING });
    const approved = await em.count(KnowledgeBaseAudit, { status: AuditStatus.APPROVED });
    const rejected = await em.count(KnowledgeBaseAudit, { status: AuditStatus.REJECTED });
    const cancelled = await em.count(KnowledgeBaseAudit, { status: AuditStatus.CANCELLED });
    const total = await em.count(KnowledgeBaseAudit);

    return {
      status: "success",
      pending,
      approved,
      rejected,
      cancelled,
      total,
    };
  });
