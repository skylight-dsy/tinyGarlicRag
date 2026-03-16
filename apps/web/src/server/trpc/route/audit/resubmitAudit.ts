// src/server/trpc/routes/knowledgeAudit/resubmitAudit.ts
import { EntityManager } from "@mikro-orm/core";
import { TRPCError } from "@trpc/server";
import { KnowledgeBase } from "src/server/db/entities/knowledgeBase";
import { AuditStatus, KnowledgeBaseAudit } from "src/server/db/entities/KnowledgeBaseAudit";
import { User } from "src/server/db/entities/user";
import { authProcedure } from "src/server/trpc/procedure/base";
import { forkEntityManager } from "src/utils/getOrm";
import { z } from "zod";

export const resubmitAudit = authProcedure
  .meta({
    openapi: {
      method: "POST",
      path: "/knowledgeAudit/resubmit",
      tags: ["knowledgeAudit"],
      summary: "重新提交审核申请",
    },
  })
  .input(z.object({
    knowledgeBaseId: z.number(),
  }))
  .mutation(async ({ input, ctx: { user } }) => {
    const em: EntityManager = await forkEntityManager();

    // 查找智能体
    const knowledgeBase = await em.findOne(KnowledgeBase, { id: input.knowledgeBaseId });
    if (!knowledgeBase) {
      throw new TRPCError({ code: "NOT_FOUND", message: "智能体未找到" });
    }

    // 验证是否为智能体创建者
    if (knowledgeBase.userId !== user.id) {
      throw new TRPCError({ code: "FORBIDDEN", message: "只能重新提交自己创建的智能体审核" });
    }

    // 检查是否已有待审核的记录
    const existingPendingAudit = await em.findOne(KnowledgeBaseAudit, {
      knowledgeBaseId: input.knowledgeBaseId,
      status: AuditStatus.PENDING,
    });

    if (existingPendingAudit) {
      throw new TRPCError({ code: "BAD_REQUEST", message: "该智能体已有待审核的申请" });
    }

    // 查找最新的审核记录，确认是被拒绝或已取消的
    const latestAudit = await em.findOne(
      KnowledgeBaseAudit,
      { knowledgeBaseId: input.knowledgeBaseId },
      { orderBy: { createTime: "DESC" } },
    );

    if (latestAudit && latestAudit.status !== AuditStatus.REJECTED && latestAudit.status !== AuditStatus.CANCELLED) {
      throw new TRPCError({ code: "BAD_REQUEST", message: "只能重新提交被拒绝或已取消的审核申请" });
    }

    // 创建新的审核记录
    const newAudit = new KnowledgeBaseAudit({
      knowledgeBaseId: input.knowledgeBaseId,
      applicantId: user.id,
      status: AuditStatus.PENDING,
      remark: "重新提交审核",
    });

    em.persist(newAudit);
    await em.flush();

    return {
      status: "success",
      message: "审核申请已重新提交",
      data: {
        auditId: newAudit.id,
      },
    };
  });
