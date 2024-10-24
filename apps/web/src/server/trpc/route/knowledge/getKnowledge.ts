import { EntityManager } from "@mikro-orm/core";
import { TRPCError } from "@trpc/server";
import { KnowledgeBase } from "src/server/db/entities/knowledgeBase";
import { KnowledgeBaseUserRelation } from "src/server/db/entities/knowledgeBaseUserRelation";
import { Role, User } from "src/server/db/entities/user";
import { authProcedure } from "src/server/trpc/procedure/base";
import { forkEntityManager } from "src/utils/get-orm";

// 定义函数来获取知识库
export const getKnowledgeBases = authProcedure
  .meta({
    openapi: {
      method: "GET",
      path: "/knowledge-base/get",
      tags: ["knowledge-base"],
      summary: "获取现有知识库",
    },
  })
  .query(async ({ ctx: { user } }) => {
    const em: EntityManager = await forkEntityManager();

    // 验证用户是否存在
    const foundUser = await em.findOne(User, { id: user?.id });
    if (!foundUser) {
      throw new TRPCError({ code: "NOT_FOUND", message: "用户未找到" });
    }

    // 如果用户是 ADMIN，返回所有知识库
    if (foundUser.role === Role.ADMIN) {
      const allKnowledgeBases = await em.find(KnowledgeBase, {});
      return {
        status: "success",
        data: allKnowledgeBases,
      };
    }

    // 如果用户是知识库管理员，返回用户管理的知识库，并加载关联的 KnowledgeBase
    const managedKnowledgeBasesRelations = await em.find(
      KnowledgeBaseUserRelation,
      { user: foundUser.id, isAdmin: true },
      { populate: ["knowledgeBase"]}, // 显式加载关联的 knowledgeBase
    );

    // 提取完整的 KnowledgeBase 实体
    const managedKnowledgeBases = managedKnowledgeBasesRelations.map((relation) => relation.knowledgeBase);

    console.log(managedKnowledgeBases);

    return {
      status: "success",
      data: managedKnowledgeBases,
    };
  });
