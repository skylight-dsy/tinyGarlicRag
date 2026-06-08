import { EntityManager } from "@mikro-orm/core";
import { KnowledgeBase } from "src/server/db/entities/knowledgeBase";
import { KnowledgeBaseAudit } from "src/server/db/entities/KnowledgeBaseAudit";
import { User } from "src/server/db/entities/user";
import { authProcedure } from "src/server/trpc/procedure/base";
import { forkEntityManager } from "src/utils/getOrm";
import { z } from "zod";

export const getMyAuditList = authProcedure
  .meta({
    openapi: {
      method: "GET",
      path: "/knowledgeAudit/my-list",
      tags: ["knowledgeAudit"],
      summary: "获取自己提交的审核列表",
    },
  })
  .input(z.object({
    status: z.string().optional(),
  }))
  .query(async ({ input, ctx: { user } }) => {
    const em: EntityManager = await forkEntityManager();


    // 构建查询条件 - 只查询自己提交的
    const where: Record<string, unknown> = {
      applicantId: user.id,
    };
    if (input.status) {
      where.status = input.status;
    }

    const rawAudits = await em.find(KnowledgeBaseAudit, where, {
      orderBy: { createTime: "DESC" },
    });

    // 对 PENDING 状态按 knowledgeBaseId 去重，每个智能体只保留最新一条
    const seenPendingKbIds = new Set<number>();
    const audits = rawAudits.filter((audit) => {
      if (audit.status !== "pending") return true;
      if (seenPendingKbIds.has(audit.knowledgeBaseId)) return false;
      seenPendingKbIds.add(audit.knowledgeBaseId);
      return true;
    });

    const knowledgeBaseIds = audits.map((a) => a.knowledgeBaseId);

    const knowledgeBases = await em.find(KnowledgeBase, {
      id: { $in: knowledgeBaseIds },
    });
    const knowledgeBaseMap = new Map(knowledgeBases.map((kb) => [kb.id, kb]));
    const foundUser = await em.findOne(User, { id: user.id });

    const data = audits.map((audit) => {
      const kb = knowledgeBaseMap.get(audit.knowledgeBaseId);

      return {
        id: audit.id,
        knowledgeBaseId: audit.knowledgeBaseId,
        knowledgeBase: kb ? {
          id: kb.id,
          name: kb.name,
          description: kb.description ?? null,
          coverImage: kb.coverImage ?? null,
          knowledgeBaseId: kb.knowledgeBaseId ?? null,
        } : null,
        applicant: {
          id: foundUser!.id,
          name: foundUser!.name,
          department: foundUser!.department ? {
            name: foundUser!.department.name,
          } : null,
        },
        status: audit.status,
        triggerReason: audit.triggerReason,
        createTime: audit.createTime ?? null,
        auditTime: audit.auditTime ?? null,
        rejectReason: audit.rejectReason ?? null,
      };
    });

    return {
      status: "success",
      data,
    };
  });
