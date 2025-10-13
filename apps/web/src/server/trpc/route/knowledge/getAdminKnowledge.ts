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
  // 递归到最顶级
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

    // 定义返回结果格式化函数
    const formatKnowledgeBase = async (kb: KnowledgeBase) => {
      // 递归 populate parent，确保 parent 不为 undefined
      const creator = await em.findOne(User, { id: kb.userId }, { populate: ["department.parent.parent.parent"]});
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
    };

    // 如果提供了知识库 ID，查询单个
    if (input) {
      const knowledgeBase = await em.findOne(KnowledgeBase, { id: input });
      if (knowledgeBase) {
        const result = await formatKnowledgeBase(knowledgeBase);
        return {
          status: "success",
          data: [result],
        };
      } else {
        return {
          status: "success",
          data: [],
        };
      }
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

    const result = await Promise.all(manageableKnowledgeBases.map(formatKnowledgeBase));

    return {
      status: "success",
      data: result,
    };
  });
