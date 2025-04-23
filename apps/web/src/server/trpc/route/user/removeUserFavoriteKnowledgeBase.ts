import { EntityManager } from "@mikro-orm/core";
import { KnowledgeBase } from "src/server/db/entities/knowledgeBase";
import { User } from "src/server/db/entities/user";
import { UserFavoriteKnowledgeBase } from "src/server/db/entities/userFavoriteKnowledgeBase";
import { authProcedure } from "src/server/trpc/procedure/base";
import { forkEntityManager } from "src/utils/getOrm";
import { z } from "zod";

// 取消用户收藏的知识库
export const removeUserFavoriteKnowledgeBase = authProcedure
  .meta({
    openapi: {
      method: "POST",
      path: "/user/unfavorite-knowledge-base",
      tags: ["user"],
      summary: "取消用户收藏的知识库",
    },
  })
  .input(
    z.object({
      knowledgeBaseId: z.number(), // 接收知识库的 ID
    }),
  )
  .mutation(async ({ input, ctx: { user } }) => {
    // 获取 EntityManager
    const em: EntityManager = await forkEntityManager();

    // 检查用户是否存在
    const existingUser = await em.findOne(User, { id: user!.id });

    // 检查知识库是否存在
    const knowledgeBase = await em.findOne(KnowledgeBase, { id: input.knowledgeBaseId });
    if (!knowledgeBase) {
      return {
        code: "ERROR",
        error: { message: "知识库不存在" },
      };
    }

    // 检查用户是否已收藏该知识库
    const existingFavorite = await em.findOne(UserFavoriteKnowledgeBase, {
      user: existingUser!,
      knowledgeBase,
    });

    if (!existingFavorite) {
      return {
        code: "ERROR",
        error: { message: "用户未收藏该知识库" },
      };
    }

    // 删除收藏记录
    await em.removeAndFlush(existingFavorite);

    // 更新知识库的收藏次数
    knowledgeBase.favoriteCount = Math.max(0, knowledgeBase.favoriteCount - 1);
    await em.flush();

    return {
      code: "SUCCESS",
      data: { message: "取消收藏成功" },
    };
  });
