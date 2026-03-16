// src/server/trpc/routes/knowledgeAudit/cancelAudit.ts
import { EntityManager } from "@mikro-orm/core";
import { TRPCError } from "@trpc/server";
import { AuditStatus, KnowledgeBaseAudit } from "src/server/db/entities/KnowledgeBaseAudit";
import { User } from "src/server/db/entities/user";
import { authProcedure } from "src/server/trpc/procedure/base";
import { forkEntityManager } from "src/utils/getOrm";
import { z } from "zod";

export const cancelAudit = authProcedure
  .meta({
    openapi: {
      method: "POST",
      path: "/knowledgeAudit/cancel",
      tags: ["knowledgeAudit"],
      summary: "取消审核申请",
    },
  })
  .input(z.object({ id: z.number() }))
  .mutation(async ({ input, ctx: { user } }) => {
    const em: EntityManager = await forkEntityManager();

    const audit = await em.findOne(KnowledgeBaseAudit, { id: input.id });
    if (!audit) {
      throw new TRPCError({ code: "NOT_FOUND", message: "审核记录未找到" });
    }

    // 只能取消自己提交的审核
    if (audit.applicantId !== user.id) {
      throw new TRPCError({ code: "FORBIDDEN", message: "无权限操作" });
    }

    // 只能取消待审核状态的记录
    if (audit.status !== AuditStatus.PENDING) {
      throw new TRPCError({ code: "BAD_REQUEST", message: "只能取消待审核的申请" });
    }

    audit.status = AuditStatus.CANCELLED;
    await em.flush();

    return {
      status: "success",
      message: "审核已取消",
    };
  });
