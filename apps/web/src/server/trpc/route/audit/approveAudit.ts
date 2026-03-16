// src/server/trpc/routes/knowledgeAudit/approveAudit.ts
import { EntityManager } from "@mikro-orm/core";
import { TRPCError } from "@trpc/server";
import { KnowledgeBase } from "src/server/db/entities/knowledgeBase";
import { AuditStatus,KnowledgeBaseAudit } from "src/server/db/entities/KnowledgeBaseAudit";
import { Role,User } from "src/server/db/entities/user";
import { adminAuthProcedure } from "src/server/trpc/procedure/base";
import { forkEntityManager } from "src/utils/getOrm";
import { z } from "zod";

// 定义输入模式
export const ApproveAuditSchema = z.object({
  id: z.number(),
});

// 定义响应模式
export const ApproveAuditResponseSchema = z.object({
  status: z.string(),
  message: z.string(),
});

export const approveAudit = adminAuthProcedure
  .meta({
    openapi: {
      method: "POST",
      path: "/knowledgeAudit/approve",
      tags: ["knowledgeAudit"],
      summary: "审核通过智能体",
    },
  })
  .input(ApproveAuditSchema)
  .output(ApproveAuditResponseSchema)
  .mutation(async ({ input, ctx: { user } }) => {
    const em: EntityManager = await forkEntityManager();


    // 查找审核记录
    const audit = await em.findOne(KnowledgeBaseAudit, { id: input.id });
    if (!audit) {
      throw new TRPCError({ code: "NOT_FOUND", message: "审核记录未找到" });
    }

    if (audit.status !== AuditStatus.PENDING) {
      throw new TRPCError({ code: "BAD_REQUEST", message: "该记录已被处理" });
    }

    // 更新审核状态
    audit.status = AuditStatus.APPROVED;
    audit.auditorId = user.id;
    audit.auditTime = new Date();

    // 同时更新智能体的发布状态
    const knowledgeBase = await em.findOne(KnowledgeBase, { id: audit.knowledgeBaseId });
    if (knowledgeBase) {
      knowledgeBase.isPublished = true;
    }

    await em.flush();

    return {
      status: "success",
      message: "审核通过成功",
    };
  });
