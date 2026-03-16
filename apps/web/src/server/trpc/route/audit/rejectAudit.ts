// src/server/trpc/routes/knowledgeAudit/rejectAudit.ts
import { EntityManager } from "@mikro-orm/core";
import { TRPCError } from "@trpc/server";
import { KnowledgeBase } from "src/server/db/entities/knowledgeBase";
import { AuditStatus, KnowledgeBaseAudit } from "src/server/db/entities/KnowledgeBaseAudit";
import { Role, User } from "src/server/db/entities/user";
import { adminAuthProcedure } from "src/server/trpc/procedure/base";
import { forkEntityManager } from "src/utils/getOrm";
import { z } from "zod";

// 定义输入模式
export const RejectAuditSchema = z.object({
  id: z.number(),
  rejectReason: z.string().min(1, "拒绝原因不能为空").max(500, "拒绝原因不能超过500字"),
});

// 定义响应模式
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


    // 查找审核记录
    const audit = await em.findOne(KnowledgeBaseAudit, { id: input.id });
    if (!audit) {
      throw new TRPCError({ code: "NOT_FOUND", message: "审核记录未找到" });
    }

    if (audit.status !== AuditStatus.PENDING) {
      throw new TRPCError({ code: "BAD_REQUEST", message: "该记录已被处理" });
    }

    // 查找对应的智能体并取消发布
    const knowledgeBase = await em.findOne(KnowledgeBase, { id: audit.knowledgeBaseId });
    if (knowledgeBase) {
      knowledgeBase.isPublished = false;
    }

    // 更新审核状态
    audit.status = AuditStatus.REJECTED;
    audit.auditorId = user.id;
    audit.auditTime = new Date();
    audit.rejectReason = input.rejectReason;

    await em.flush();

    return {
      status: "success",
      message: "审核拒绝成功，智能体已取消发布",
    };
  });
