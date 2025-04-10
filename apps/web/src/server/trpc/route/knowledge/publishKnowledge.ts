import { EntityManager } from "@mikro-orm/core";
import { TRPCError } from "@trpc/server";
import { KnowledgeBase } from "src/server/db/entities/knowledgeBase";
import { libraryAdminAuthProcedure } from "src/server/trpc/procedure/base";
import { forkEntityManager } from "src/utils/getOrm";
import { z } from "zod";

// 定义函数来发布或取消发布智能体
export const togglePublishKnowledgeBase = libraryAdminAuthProcedure
  .meta({
    openapi: {
      method: "POST",
      path: "/knowledge-base/toggle-publish",
      tags: ["knowledge-base"],
      summary: "发布或取消发布智能体",
    },
  })
  .input(z.object({
    knowledgeBaseId: z.number(),
    isPublished: z.boolean(),
  }))
  .mutation(async ({ input }) => {
    const em: EntityManager = await forkEntityManager();
    const { knowledgeBaseId, isPublished } = input;

    // 查找要更新的智能体
    const knowledgeBase = await em.findOne(KnowledgeBase, { id: knowledgeBaseId });
    if (!knowledgeBase) {
      throw new TRPCError({ code: "NOT_FOUND", message: "智能体未找到" });
    }


    // 更新智能体的发布状态
    knowledgeBase.isPublished = isPublished;
    await em.persistAndFlush(knowledgeBase);

    return {
      status: "success",
      message: `智能体已${isPublished ? "发布" : "取消发布"}`,
    };
  });
