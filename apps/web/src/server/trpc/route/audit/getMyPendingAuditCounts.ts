// src/server/trpc/routes/knowledgeAudit/getMyPendingAuditCounts.ts
import { EntityManager } from "@mikro-orm/core";
import { TRPCError } from "@trpc/server";
import { AuditStatus, KnowledgeBaseAudit } from "src/server/db/entities/KnowledgeBaseAudit";
import { User } from "src/server/db/entities/user";
import { authProcedure } from "src/server/trpc/procedure/base";
import { forkEntityManager } from "src/utils/getOrm";
import { z } from "zod";

export const getMyPendingAuditCounts = authProcedure
  .meta({
    openapi: {
      method: "GET",
      path: "/knowledgeAudit/my-counts",
      tags: ["knowledgeAudit"],
      summary: "获取自己提交的各审核状态数量",
    },
  })
  .input(z.void())
  .query(async ({ ctx: { user } }) => {
    const em: EntityManager = await forkEntityManager();


    const pending = await em.count(KnowledgeBaseAudit, { applicantId: user.id, status: AuditStatus.PENDING });
    const approved = await em.count(KnowledgeBaseAudit, { applicantId: user.id, status: AuditStatus.APPROVED });
    const rejected = await em.count(KnowledgeBaseAudit, { applicantId: user.id, status: AuditStatus.REJECTED });
    const cancelled = await em.count(KnowledgeBaseAudit, { applicantId: user.id, status: AuditStatus.CANCELLED });
    const total = await em.count(KnowledgeBaseAudit, { applicantId: user.id });

    return {
      status: "success",
      pending,
      approved,
      rejected,
      cancelled,
      total,
    };
  });
