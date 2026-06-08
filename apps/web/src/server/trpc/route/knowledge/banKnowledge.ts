// 5.12：系统管理员永久封禁。终态，不可恢复。
// - 任意状态都可封禁（含 DRAFT / PUBLISHED / TAKEDOWN）。
// - 封禁后：作者只读、系统管理员也不能再代提、所有提交按钮禁用。
import { EntityManager } from "@mikro-orm/core";
import { TRPCError } from "@trpc/server";
import { KnowledgeBase, PublishStatus } from "src/server/db/entities/knowledgeBase";
import { AuditStatus, KnowledgeBaseAudit } from "src/server/db/entities/KnowledgeBaseAudit";
import { adminAuthProcedure } from "src/server/trpc/procedure/base";
import { forkEntityManager } from "src/utils/getOrm";
import { z } from "zod";

export const BanKnowledgeInput = z.object({
  knowledgeBaseId: z.number(),
  reason: z.string().min(1, "请填写封禁原因").max(500),
});

export const banKnowledge = adminAuthProcedure
  .meta({
    openapi: {
      method: "POST",
      path: "/knowledge-base/ban",
      tags: ["knowledge-base"],
      summary: "系统管理员永久封禁智能体",
    },
  })
  .input(BanKnowledgeInput)
  .output(z.object({ status: z.string(), message: z.string() }))
  .mutation(async ({ input, ctx: { user } }) => {
    const em: EntityManager = await forkEntityManager();
    const kb = await em.findOne(KnowledgeBase, { id: input.knowledgeBaseId });
    if (!kb) {
      throw new TRPCError({ code: "NOT_FOUND", message: "智能体未找到" });
    }
    if (kb.publishStatus === PublishStatus.BANNED) {
      throw new TRPCError({ code: "BAD_REQUEST", message: "该智能体已被封禁" });
    }

    // 自动取消尚在 pending 的审核（封禁终态不应再保留可处理的审核）
    const pendings = await em.find(KnowledgeBaseAudit, {
      knowledgeBaseId: kb.id,
      status: AuditStatus.PENDING,
    });
    for (const p of pendings) {
      p.status = AuditStatus.CANCELLED;
    }

    kb.publishStatus = PublishStatus.BANNED;
    kb.isPublished = false;
    kb.bannedReason = input.reason;
    kb.bannedBy = user.id;
    kb.bannedTime = new Date();
    await em.flush();

    return { status: "success", message: "已永久封禁" };
  });
