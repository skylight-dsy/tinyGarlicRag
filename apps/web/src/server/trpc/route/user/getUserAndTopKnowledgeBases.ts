import { EntityManager } from "@mikro-orm/core";
import { KnowledgeBase } from "src/server/db/entities/knowledgeBase";
import { User } from "src/server/db/entities/user";
import { UserFavoriteKnowledgeBase } from "src/server/db/entities/userFavoriteKnowledgeBase";
import { authProcedure } from "src/server/trpc/procedure/base";
import { forkEntityManager } from "src/utils/getOrm";

export const getUserAndTopKnowledgeBases = authProcedure
  .meta({
    openapi: {
      method: "GET",
      path: "/user/favorite-and-top-knowledge-bases",
      tags: ["user"],
      summary: "获取用户收藏的知识库和平台热门知识库",
    },
  })
  .query(async ({ ctx: { user } }) => {
    // 获取 EntityManager
    const em: EntityManager = await forkEntityManager();

    // 检查用户是否存在
    const existingUser = await em.findOne(User, { id: user!.id });

    // 获取当前用户收藏的知识库
    const userFavorites = await em.find(
      UserFavoriteKnowledgeBase,
      { user: existingUser },
      { populate: ["knowledgeBase"]}, // 预加载关联的知识库
    );

    // 提取用户收藏的知识库对象数组
    const userFavoriteKnowledgeBases = userFavorites.map((favorite) => favorite.knowledgeBase);

    // 获取平台收藏次数最多的前 10 个知识库
    const topKnowledgeBases = await em.find(
      KnowledgeBase,
      {},
      { orderBy: { favoriteCount: "desc" }, limit: 10 }, // 按收藏次数降序排列，限制返回 10 条
    );

    return {
      code: "SUCCESS",
      data: {
        userFavorites: userFavoriteKnowledgeBases, // 用户收藏的知识库
        topKnowledgeBases: topKnowledgeBases, // 平台热门知识库
      },
    };
  });
