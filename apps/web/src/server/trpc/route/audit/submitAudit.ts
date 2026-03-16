// src/server/trpc/routes/knowledgeAudit/submitAudit.ts
import { EntityManager } from "@mikro-orm/core";
import { TRPCError } from "@trpc/server";
import { KnowledgeBase } from "src/server/db/entities/knowledgeBase";
import { AuditStatus,KnowledgeBaseAudit } from "src/server/db/entities/KnowledgeBaseAudit";
import { User } from "src/server/db/entities/user";
import { authProcedure } from "src/server/trpc/procedure/base";
import { forkEntityManager } from "src/utils/getOrm";
import { z } from "zod";

// 定义输入模式
export const SubmitAuditSchema = z.object({
  knowledgeBaseId: z.number(),
  remark: z.string().max(500).optional(),
});

// 定义响应模式
export const SubmitAuditResponseSchema = z.object({
  status: z.string(),
  message: z.string(),
  data: z.object({
    auditId: z.number(),
  }).optional(),
});

export const submitAudit = authProcedure
  .meta({
    openapi: {
      method: "POST",
      path: "/knowledgeAudit/submit",
      tags: ["knowledgeAudit"],
      summary: "提交智能体审核申请",
    },
  })
  .input(SubmitAuditSchema)
  .output(SubmitAuditResponseSchema)
  .mutation(async ({ input, ctx: { user } }) => {
    const em: EntityManager = await forkEntityManager();


    // 验证智能体是否存在
    const knowledgeBase = await em.findOne(KnowledgeBase, { id: input.knowledgeBaseId });
    if (!knowledgeBase) {
      throw new TRPCError({ code: "NOT_FOUND", message: "智能体未找到" });
    }

    // 验证是否为智能体创建者
    if (knowledgeBase.userId !== user.id) {
      throw new TRPCError({ code: "FORBIDDEN", message: "只能提交自己创建的智能体审核" });
    }

    // 检查是否已有待审核的记录
    const existingAudit = await em.findOne(KnowledgeBaseAudit, {
      knowledgeBaseId: input.knowledgeBaseId,
      status: AuditStatus.PENDING,
    });

    if (existingAudit) {
      throw new TRPCError({ code: "BAD_REQUEST", message: "该智能体已有待审核的申请" });
    }

    // 创建审核记录
    const audit = new KnowledgeBaseAudit({
      knowledgeBaseId: input.knowledgeBaseId,
      applicantId: user.id,
      status: AuditStatus.PENDING,
      remark: input.remark,
    });

    em.persist(audit);
    await em.flush();

    return {
      status: "success",
      message: "审核申请提交成功",
      data: {
        auditId: audit.id,
      },
    };
  });
