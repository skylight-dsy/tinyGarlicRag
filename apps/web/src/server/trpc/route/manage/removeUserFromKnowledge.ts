import { EntityManager } from "@mikro-orm/core";
import { TRPCError } from "@trpc/server";
import { KnowledgeBase } from "src/server/db/entities/knowledgeBase";
import { KnowledgeBaseUserRelation } from "src/server/db/entities/knowledgeBaseUserRelation";
import { User } from "src/server/db/entities/user";
import { authProcedure } from "src/server/trpc/procedure/base";
import { forkEntityManager } from "src/utils/get-orm";
import { z } from "zod";

// 定义移除用户的输入模式
export const RemoveUserFromKnowledgeBaseInput = z.object({
  knowledgeBaseId: z.number().min(1), // 知识库ID，必须大于等于1
  userId: z.number().min(1), // 用户ID，不能为空
});

// 定义移除用户的输出模式
export const RemoveUserFromKnowledgeBaseResponse = z.object({
  success: z.boolean(),
  message: z.string(),
});

export const removeUserFromKnowledgeBase = authProcedure
  .meta({
    openapi: {
      method: "POST",
      path: "/knowledge-base/remove-user",
      tags: ["knowledge-base"],
      summary: "从知识库中移除成员",
    },
  })
  .input(RemoveUserFromKnowledgeBaseInput)
  .output(RemoveUserFromKnowledgeBaseResponse)
  .mutation(async ({ input, ctx: { user } }) => {
    const em: EntityManager = await forkEntityManager();

    // 验证当前用户是否为管理员
    const foundUser = await em.findOne(User, { id: user?.id });
    if (!foundUser) {
      throw new TRPCError({ code: "NOT_FOUND", message: "用户未找到" });
    }

    // 查找指定知识库
    const knowledgeBase = await em.findOne(KnowledgeBase, { id: input.knowledgeBaseId });
    if (!knowledgeBase) {
      throw new TRPCError({ code: "NOT_FOUND", message: "知识库未找到" });
    }

    // 查找指定用户
    const externalUser = await em.findOne(User, { id: input.userId });
    if (!externalUser) {
      throw new TRPCError({ code: "NOT_FOUND", message: "用户未找到" });
    }

    // 查找该用户在知识库中的关系
    const relation = await em.findOne(KnowledgeBaseUserRelation, {
      knowledgeBase,
      user: externalUser,
    });

    if (!relation) {
      throw new TRPCError({ code: "NOT_FOUND", message: "该用户不是该知识库的成员" });
    }

    // 检查该成员是否是管理员
    if (relation.isAdmin) {
      throw new TRPCError({ code: "BAD_REQUEST", message: "不能移除知识库管理员" });
    }

    console.log("---");
    console.log(relation);

    // 移除用户与知识库的关系
    await em.removeAndFlush(relation);

    return {
      success: true,
      message: "用户成功从知识库中移除",
    };
  });
