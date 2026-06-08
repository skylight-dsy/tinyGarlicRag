import { EntityManager } from "@mikro-orm/core";
import { TRPCError } from "@trpc/server";
import { KnowledgeBase } from "src/server/db/entities/knowledgeBase";
import { libraryAdminAuthProcedure } from "src/server/trpc/procedure/base";
import { forkEntityManager } from "src/utils/getOrm";
import { z } from "zod";

// 查询知识库是否发布
export const getKnowledgeBasePublishStatus = libraryAdminAuthProcedure
  .meta({
    openapi: {
      method: "GET",
      path: "/knowledge-base/publish-status",
      tags: ["knowledge-base"],
      summary: "查询知识库是否已发布",
    },
  })
  .input(
    z.object({
      knowledgeBaseId: z.number().min(1, "知识库ID不能为空"),
    }),
  )
  .query(async ({ input }) => {
    const em: EntityManager = await forkEntityManager();

    // 查找知识库
    const knowledgeBase = await em.findOne(KnowledgeBase, { id: input.knowledgeBaseId });
    if (!knowledgeBase) {
      throw new TRPCError({ code: "NOT_FOUND", message: "知识库未找到" });
    }

    // 返回发布状态
    return {
      isPublished: knowledgeBase.isPublished,
      publishStatus: knowledgeBase.publishStatus,
    };
  });
