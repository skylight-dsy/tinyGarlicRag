import { EntityManager } from "@mikro-orm/core";
import { TRPCError } from "@trpc/server";
import { KnowledgeBase } from "src/server/db/entities/knowledgeBase";
import { KnowledgeBaseUserRelation } from "src/server/db/entities/knowledgeBaseUserRelation";
import { Role, User } from "src/server/db/entities/user";
import { authProcedure } from "src/server/trpc/procedure/base";
import { forkEntityManager } from "src/utils/get-orm";
import { z } from "zod";

// 定义函数来发布或取消发布知识库
export const togglePublishKnowledgeBase = authProcedure
  .meta({
    openapi: {
      method: "POST",
      path: "/knowledge-base/toggle-publish",
      tags: ["knowledge-base"],
      summary: "发布或取消发布知识库",
    },
  })
  .input(z.object({
    knowledgeBaseId: z.number(),
    isPublished: z.boolean(),
  }))
  .mutation(async ({ ctx: { user }, input }) => {
    const em: EntityManager = await forkEntityManager();
    const { knowledgeBaseId, isPublished } = input;

    // 验证用户是否存在
    const foundUser = await em.findOne(User, { id: user?.id });
    if (!foundUser) {
      throw new TRPCError({ code: "NOT_FOUND", message: "用户未找到" });
    }

    // 查找要更新的知识库
    const knowledgeBase = await em.findOne(KnowledgeBase, { id: knowledgeBaseId });
    if (!knowledgeBase) {
      throw new TRPCError({ code: "NOT_FOUND", message: "知识库未找到" });
    }

    // 检查用户权限：只有管理员或知识库管理员可以发布/取消发布
    if (foundUser.role !== Role.ADMIN) {
      const relation = await em.findOne(KnowledgeBaseUserRelation, {
        user: foundUser.id,
        knowledgeBase: knowledgeBase.id,
        isAdmin: true,
      });

      if (!relation) {
        throw new TRPCError({ code: "FORBIDDEN", message: "没有权限发布/取消发布该知识库" });
      }
    }

    // 更新知识库的发布状态
    knowledgeBase.isPublished = isPublished;
    await em.persistAndFlush(knowledgeBase);

    return {
      status: "success",
      message: `知识库已${isPublished ? "发布" : "取消发布"}`,
    };
  });
