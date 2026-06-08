// src/server/trpc/routes/knowledgeAudit/getAuditList.ts
import { EntityManager } from "@mikro-orm/core";
import { KnowledgeBase } from "src/server/db/entities/knowledgeBase";
import { KnowledgeBaseAudit } from "src/server/db/entities/KnowledgeBaseAudit";
import { User } from "src/server/db/entities/user";
import { adminAuthProcedure } from "src/server/trpc/procedure/base";
import { forkEntityManager } from "src/utils/getOrm";
import { z } from "zod";

// 定义输入模式
export const GetAuditListSchema = z.object({
  status: z.string().optional(),
});

export const getAuditList = adminAuthProcedure
  .meta({
    openapi: {
      method: "GET",
      path: "/knowledgeAudit/list",
      tags: ["knowledgeAudit"],
      summary: "获取智能体审核列表",
    },
  })
  .input(GetAuditListSchema)
  .query(async ({ input, ctx: { user: _user } }) => {
    const em: EntityManager = await forkEntityManager();

    // 构建查询条件
    const where: Record<string, unknown> = {};
    if (input.status) {
      where.status = input.status;
    }

    // 查询审核列表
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

    // 获取所有相关的智能体ID和用户ID
    const knowledgeBaseIds = audits.map((a) => a.knowledgeBaseId);
    const applicantIds = audits.map((a) => a.applicantId);

    // 批量查询智能体
    const knowledgeBases = await em.find(KnowledgeBase, {
      id: { $in: knowledgeBaseIds },
    });
    const knowledgeBaseMap = new Map(knowledgeBases.map((kb) => [kb.id, kb]));

    // 批量查询用户（包含部门）
    const users = await em.find(User, {
      id: { $in: applicantIds },
    }, {
      populate: ["department"],
    });
    const userMap = new Map(users.map((u) => [u.id, u]));

    // 格式化返回数据
    const data = audits.map((audit) => {
      const kb = knowledgeBaseMap.get(audit.knowledgeBaseId);
      const applicant = userMap.get(audit.applicantId);

      return {
        id: audit.id,
        knowledgeBaseId: audit.knowledgeBaseId,
        knowledgeBase: kb ? {
          id: kb.id,
          name: kb.name,
          description: kb.description ?? null,
          coverImage: kb.coverImage ?? null,
          knowledgeBaseId: kb.knowledgeBaseId ?? null, // 远程后端返回的智能体ID
        } : null,
        applicant: applicant ? {
          id: applicant.id,
          name: applicant.name,
          department: applicant.department ? {
            name: applicant.department.name,
          } : null,
        } : null,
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
