import { EntityManager } from "@mikro-orm/core";
import { TRPCError } from "@trpc/server";
import { KnowledgeBaseUserRelation } from "src/server/db/entities/knowledgeBaseUserRelation";
import { authProcedure } from "src/server/trpc/procedure/base";
import { forkEntityManager } from "src/utils/get-orm";

// 获取用户可用的智能体
export const getUserKnowledgeBaseConfig = authProcedure
  .meta({
    openapi: {
      method: "GET",
      path: "/knowledge-base/accessible",
      tags: ["knowledge-base"],
      summary: "获取用户可访问的智能体列表",
    },
  })
  .query(async ({ ctx: { user } }) => {
    const em: EntityManager = await forkEntityManager();

    // 验证用户是否存在
    if (!user) {
      throw new TRPCError({ code: "UNAUTHORIZED", message: "用户未认证" });
    }

    // 获取与当前用户相关的所有 KnowledgeBaseUserRelation 实体
    const relations = await em.find(KnowledgeBaseUserRelation, {
      user: user.id,
    }, { populate: ["knowledgeBase"]});

    // 使用 Map 去重
    const knowledgeBaseMap = new Map<number, { id: number; name: string;
      coverImage: string | undefined;description: string | undefined }>();

    relations.forEach((relation) => {
      const kb = relation.knowledgeBase;
      if (kb.isPublished && !knowledgeBaseMap.has(kb.id)) {
        knowledgeBaseMap.set(kb.id, {
          id: kb.id,
          name: kb.name,
          coverImage:kb.coverImage,
          description:kb.description,
        });
      }
    });

    return {
      status: "success",
      data: Array.from(knowledgeBaseMap.values()),
    };
  });
