import { EntityManager } from "@mikro-orm/core";
import { KnowledgeBase } from "src/server/db/entities/knowledgeBase"; // 假设 KnowledgeBase 类的路径
import { User } from "src/server/db/entities/user"; // 假设 User 类的路径
import { UserFavoriteKnowledgeBase } from "src/server/db/entities/userFavoriteKnowledgeBase";
import { authProcedure } from "src/server/trpc/procedure/base";
import { forkEntityManager } from "src/utils/getOrm";
import { z } from "zod";

// 添加用户喜欢的知识库
export const addUserFavoriteKnowledgeBase = authProcedure
  .meta({
    openapi: {
      method: "POST",
      path: "/user/favorite-knowledge-base",
      tags: ["user"],
      summary: "添加用户喜欢的知识库",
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

    // 检查用户是否已经收藏了该知识库
    const existingFavorite = await em.findOne(UserFavoriteKnowledgeBase, {
      user: existingUser,
      knowledgeBase,
    });

    if (existingFavorite) {
      return {
        code: "ERROR",
        error: { message: "用户已收藏该知识库" },
      };
    }

    // 创建新的收藏记录
    const favorite = new UserFavoriteKnowledgeBase({
      user: existingUser!,
      knowledgeBase,
    });

    // 保存收藏记录
    await em.persistAndFlush(favorite);

    // 更新知识库的收藏次数
    knowledgeBase.favoriteCount += 1;
    await em.flush();

    return {
      code: "SUCCESS",
      data: { message: "收藏成功" },
    };
  });
