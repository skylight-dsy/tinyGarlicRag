// src/server/trpc/routes/knowledgeAudit/getMyPendingAuditCounts.ts
import { EntityManager } from "@mikro-orm/core";
import { AuditStatus, KnowledgeBaseAudit } from "src/server/db/entities/KnowledgeBaseAudit";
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


    const allAudits = await em.find(KnowledgeBaseAudit, { applicantId: user.id }, {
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
