import { EntityManager } from "@mikro-orm/core";
import { Department } from "src/server/db/entities/department";
import { KnowledgeBase } from "src/server/db/entities/knowledgeBase";
import { KnowledgeBaseUserRelation } from "src/server/db/entities/knowledgeBaseUserRelation";
import { Role, User } from "src/server/db/entities/user";
import { UserFavoriteKnowledgeBase } from "src/server/db/entities/userFavoriteKnowledgeBase";
import { libraryAdminAuthProcedure } from "src/server/trpc/procedure/base";
import { forkEntityManager } from "src/utils/getOrm";
import { z } from "zod";

// 递归获取部门全路径字符串
function getDepartmentFullName(dept?: Department): string {
  if (!dept) return "";
  const names: string[] = [];
  let current: Department | undefined = dept;
  while (current) {
    names.unshift(current.name);
    current = current.parent;
  }
  return names.join("/");
}

export const getManageableKnowledgeBases = libraryAdminAuthProcedure
  .meta({
    openapi: {
      method: "GET",
      path: "/knowledge-base/manageable",
      tags: ["knowledge-base"],
      summary: "获取用户可管理的知识库",
    },
  })
  .input(z.number().optional())
  .query(async ({ ctx: { user }, input }) => {
    const em: EntityManager = await forkEntityManager();

    // 获取用户收藏的知识库 ID 列表
    const favoriteRelations = await em.find(UserFavoriteKnowledgeBase, {
      user: { id: user.id },
    });
    const favoriteKnowledgeBaseIds = new Set(favoriteRelations.map((rel) => rel.knowledgeBase.id));

    // 如果提供了知识库 ID，查询单个
    if (input) {
      const knowledgeBase = await em.findOne(KnowledgeBase, { id: input });
      if (knowledgeBase) {
        const creator = await em.findOne(
          User,
          { id: knowledgeBase.userId },
          { populate: ["department.parent.parent.parent"]},
        );
        return {
          status: "success",
          data: [{
            id: knowledgeBase.id,
            name: knowledgeBase.name,
            description: knowledgeBase.description || "无描述",
            isPublished: knowledgeBase.isPublished,
            createTime: knowledgeBase.createTime,
            coverImage: null,
            knowledgeBaseId: knowledgeBase.knowledgeBaseId,
            isFavorite: favoriteKnowledgeBaseIds.has(knowledgeBase.id),
            creator: {
              name: creator?.name || "未知",
              department: getDepartmentFullName(creator?.department) || "未知",
            },
            permission: knowledgeBase.permission,
          }],
        };
      }
      return { status: "success", data: []};
    }

    let manageableKnowledgeBases: KnowledgeBase[] = [];

    // 如果是 ADMIN，获取所有知识库
    if (user.role === Role.ADMIN) {
      manageableKnowledgeBases = await em.find(KnowledgeBase, {});
    }
    // 如果是 LIBRARY_ADMIN，获取 isAdmin = true 的关联知识库
    else if (user.role === Role.LIBRARY_ADMIN) {
      const adminRelations = await em.find(
        KnowledgeBaseUserRelation,
        { user: user.id, isAdmin: true },
        { populate: ["knowledgeBase"]},
      );
      manageableKnowledgeBases = adminRelations.map((rel) => rel.knowledgeBase);
    }

    // ✅ 优化：批量获取所有相关的 creator
    const userIds = [...new Set(manageableKnowledgeBases.map((kb) => kb.userId).filter(Boolean))];

    // ✅ 一次查询获取所有 creator，预加载 department
    const creators = userIds.length > 0
      ? await em.find(
        User,
        { id: { $in: userIds } },
        { populate: ["department.parent.parent.parent"]},
      )
      : [];

    // ✅ 构建 userId -> creator 的映射
    const creatorMap = new Map<number, User>();
    creators.forEach((creator) => {
      creatorMap.set(creator.id, creator);
    });

    // ✅ 格式化结果（不再需要异步查询）
    const result = manageableKnowledgeBases.map((kb) => {
      const creator = creatorMap.get(kb.userId);
      return {
        id: kb.id,
        name: kb.name,
        description: kb.description || "无描述",
        isPublished: kb.isPublished,
        createTime: kb.createTime,
        coverImage: null,
        knowledgeBaseId: kb.knowledgeBaseId,
        isFavorite: favoriteKnowledgeBaseIds.has(kb.id),
        creator: {
          name: creator?.name || "未知",
          department: getDepartmentFullName(creator?.department) || "未知",
        },
        permission: kb.permission,
      };
    });

    return {
      status: "success",
      data: result,
    };
  });
