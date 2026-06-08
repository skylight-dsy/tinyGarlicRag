// 5.10：系统管理员强制下架。
// - 仅 publishStatus = PUBLISHED 时可下架（其它状态报错）。
// - 写入 takedownReason / takedownBy / takedownTime / takedownActor='admin'。
// - 不动 publishedSnapshot（恢复时直接复用）。
import { EntityManager } from "@mikro-orm/core";
import { TRPCError } from "@trpc/server";
import { KnowledgeBase, PublishStatus } from "src/server/db/entities/knowledgeBase";
import { adminAuthProcedure } from "src/server/trpc/procedure/base";
import { forkEntityManager } from "src/utils/getOrm";
import { z } from "zod";

export const TakedownKnowledgeInput = z.object({
  knowledgeBaseId: z.number(),
  reason: z.string().min(1, "请填写下架原因").max(500),
});

export const takedownKnowledge = adminAuthProcedure
  .meta({
    openapi: {
      method: "POST",
      path: "/knowledge-base/takedown",
      tags: ["knowledge-base"],
      summary: "系统管理员强制下架智能体",
    },
  })
  .input(TakedownKnowledgeInput)
  .output(z.object({ status: z.string(), message: z.string() }))
  .mutation(async ({ input, ctx: { user } }) => {
    const em: EntityManager = await forkEntityManager();
    const kb = await em.findOne(KnowledgeBase, { id: input.knowledgeBaseId });
    if (!kb) {
      throw new TRPCError({ code: "NOT_FOUND", message: "智能体未找到" });
    }
    if (kb.publishStatus === PublishStatus.BANNED) {
      throw new TRPCError({ code: "FORBIDDEN", message: "该智能体已被封禁，无法操作" });
    }
    if (kb.publishStatus !== PublishStatus.PUBLISHED) {
      throw new TRPCError({ code: "BAD_REQUEST", message: "仅已发布的智能体可被强制下架" });
    }

    kb.publishStatus = PublishStatus.TAKEDOWN;
    kb.isPublished = false;
    kb.takedownReason = input.reason;
    kb.takedownBy = user.id;
    kb.takedownTime = new Date();
    kb.takedownActor = "admin";
    await em.flush();

    return { status: "success", message: "已强制下架" };
  });
