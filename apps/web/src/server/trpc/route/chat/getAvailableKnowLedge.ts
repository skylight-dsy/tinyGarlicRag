import { EntityManager } from "@mikro-orm/core";
import { KnowledgeBase } from "src/server/db/entities/knowledgeBase";
import { KnowledgeBaseUserRelation } from "src/server/db/entities/knowledgeBaseUserRelation";
import { authProcedure } from "src/server/trpc/procedure/base";
import { forkEntityManager } from "src/utils/getOrm";

// 获取用户可用的智能体
export const getUserAccessibleKnowledgeBases = authProcedure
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

    // 获取与当前用户相关的所有 KnowledgeBaseUserRelation 实体
    const userRelations = await em.find(
      KnowledgeBaseUserRelation,
      { user: user!.id },
      { populate: ["knowledgeBase"]},
    );

    // 使用 Map 去重（用户关联的知识库）
    const knowledgeBaseMap =
    new Map<number, { id: number; name: string;
      description?: string; coverImage?: string; isAdmin: boolean; createTime: Date }>();

    userRelations.forEach((relation) => {
      const kb = relation.knowledgeBase;
      if (kb.isPublished && !knowledgeBaseMap.has(kb.id)) {
        knowledgeBaseMap.set(kb.id, {
          id: kb.id,
          name: kb.name,
          isAdmin: relation.isAdmin,
          createTime: relation.createTime || new Date(),
        });
      }
    });

    // 获取所有 `isPublished` 为 true 且 `permission` 为 "public" 的知识库
    const publicKnowledgeBases = await em.find(
      KnowledgeBase,
      { isPublished: true, permission: "public" },
    );

    // 将 `publicKnowledgeBases` 添加到 Map 中（避免重复）
    publicKnowledgeBases.forEach((kb) => {
      if (!knowledgeBaseMap.has(kb.id)) {
        knowledgeBaseMap.set(kb.id, {
          id: kb.id,
          name: kb.name,
          description: kb.description,
          coverImage: kb.coverImage,
          isAdmin: false, // 公共知识库默认没有管理员权限
          createTime: kb.createTime || new Date(),
        });
      }
    });

    return {
      status: "success",
      data: Array.from(knowledgeBaseMap.values()),
    };
  });
