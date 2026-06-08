// 5.11：系统管理员恢复上架（强制下架的反向操作）。
// - 仅 publishStatus = TAKEDOWN 时可恢复。
// - 清空 takedownReason/takedownBy/takedownTime/takedownActor，状态回到 PUBLISHED。
import { EntityManager } from "@mikro-orm/core";
import { TRPCError } from "@trpc/server";
import { KnowledgeBase, PublishStatus } from "src/server/db/entities/knowledgeBase";
import { adminAuthProcedure } from "src/server/trpc/procedure/base";
import { forkEntityManager } from "src/utils/getOrm";
import { z } from "zod";

export const RestoreKnowledgeInput = z.object({
  knowledgeBaseId: z.number(),
});

export const restoreKnowledge = adminAuthProcedure
  .meta({
    openapi: {
      method: "POST",
      path: "/knowledge-base/restore",
      tags: ["knowledge-base"],
      summary: "系统管理员恢复上架",
    },
  })
  .input(RestoreKnowledgeInput)
  .output(z.object({ status: z.string(), message: z.string() }))
  .mutation(async ({ input }) => {
    const em: EntityManager = await forkEntityManager();
    const kb = await em.findOne(KnowledgeBase, { id: input.knowledgeBaseId });
    if (!kb) {
      throw new TRPCError({ code: "NOT_FOUND", message: "智能体未找到" });
    }
    if (kb.publishStatus !== PublishStatus.TAKEDOWN) {
      throw new TRPCError({ code: "BAD_REQUEST", message: "仅已下架状态可恢复" });
    }

    kb.publishStatus = PublishStatus.PUBLISHED;
    kb.isPublished = true;
    kb.takedownReason = undefined;
    kb.takedownBy = undefined;
    kb.takedownTime = undefined;
    kb.takedownActor = undefined;
    await em.flush();

    return { status: "success", message: "已恢复上架" };
  });
