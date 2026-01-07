import { EntityManager } from "@mikro-orm/core";
import { KnowledgeBase } from "src/server/db/entities/knowledgeBase";
import { authProcedure } from "src/server/trpc/procedure/base";
import { forkEntityManager } from "src/utils/getOrm";
import { z } from "zod";

// 定义输入模式
export const GetKnowledgeBaseCoverImagesSchema = z.object({
  ids: z.array(z.number()).min(1, "至少需要一个ID"),
});

// 定义响应模式
export const GetKnowledgeBaseCoverImagesResponseSchema = z.array(
  z.object({
    id: z.number(),
    coverImage: z.string(),
  }),
);

export const getKnowledgeBaseCoverImages = authProcedure
  .meta({
    openapi: {
      method: "POST",
      path: "/knowledge-base/cover-images",
      tags: ["knowledge-base"],
      summary: "批量获取智能体封面图",
    },
  })
  .input(GetKnowledgeBaseCoverImagesSchema)
  .output(GetKnowledgeBaseCoverImagesResponseSchema)
  .query(async ({ input }) => {
    const em: EntityManager = await forkEntityManager();

    // 如果没有传入 ID，返回空数组
    if (input.ids.length === 0) {
      return [];
    }

    // 批量查询所有知识库的封面图
    const knowledgeBases = await em.find(
      KnowledgeBase,
      { id: { $in: input.ids } },
      { fields: ["id", "coverImage"]},
    );

    // 转换为响应格式
    return knowledgeBases.map((kb) => ({
      id: kb.id,
      coverImage: kb.coverImage || "",
    }));
  });
