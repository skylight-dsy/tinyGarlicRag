import { EntityManager } from "@mikro-orm/core";
import { TRPCError } from "@trpc/server";
import { KnowledgeBase } from "src/server/db/entities/knowledgeBase";
import { KnowledgeBaseUserRelation } from "src/server/db/entities/knowledgeBaseUserRelation";
import { Role, User } from "src/server/db/entities/user";
import { authProcedure } from "src/server/trpc/procedure/base";
import { forkEntityManager } from "src/utils/getOrm";
import { z } from "zod";

// 定义添加外部用户到智能体的输入模式
export const AddUserToKnowledgeBaseInput = z.object({
  knowledgeBaseId: z.number().min(1), // 智能体ID，必须大于等于1
  userId: z.number().min(1), // 用户ID，不能为空
});

// 定义添加外部用户到智能体的输出模式
export const AddUserToKnowledgeBaseResponse = z.object({
  success: z.boolean(),
  message: z.string(),
  data: z.object({
    userId: z.number(),
    knowledgeBaseId: z.number(),
    isAdmin: z.boolean(),
  }),
});

export const addUserToKnowledgeBase = authProcedure
  .meta({
    openapi: {
      method: "POST",
      path: "/knowledge-base/add-user",
      tags: ["knowledge-base"],
      summary: "将外部用户添加到智能体",
    },
  })
  .input(AddUserToKnowledgeBaseInput)
  .output(AddUserToKnowledgeBaseResponse)
  .mutation(async ({ input, ctx: { user } }) => {
    const em: EntityManager = await forkEntityManager();

    // 验证当前用户是否为管理员
    const foundUser = await em.findOne(User, { id: user?.id });
    if (!foundUser) {
      throw new TRPCError({ code: "NOT_FOUND", message: "用户未找到" });
    }

    // 查找指定智能体
    const knowledgeBase = await em.findOne(KnowledgeBase, { id: input.knowledgeBaseId });
    if (!knowledgeBase) {
      throw new TRPCError({ code: "NOT_FOUND", message: "智能体未找到" });
    }

    // 查找指定用户
    const externalUser = await em.findOne(User, { id: input.userId });
    if (!externalUser) {
      throw new TRPCError({ code: "NOT_FOUND", message: "用户未找到" });
    }

    // 检查用户是否有权限：管理员或特定智能体的管理员
    if (foundUser.role !== Role.ADMIN && foundUser.role !== Role.LIBRARY_ADMIN) {
      throw new TRPCError({ code: "FORBIDDEN", message: "权限不足" });
    }

    // 检查用户是否已经是该智能体的成员
    const existingRelation = await em.findOne(KnowledgeBaseUserRelation, {
      knowledgeBase,
      user: externalUser,
    });

    if (existingRelation) {
      throw new TRPCError({ code: "BAD_REQUEST", message: "用户已存在于该智能体中" });
    }

    // 创建新的用户与智能体的关系，并默认将其设置为普通用户
    const relation = new KnowledgeBaseUserRelation({
      knowledgeBase,
      user: externalUser,
      isAdmin: false, // 默认用户为普通成员
    });

    // 保存到数据库
    await em.persistAndFlush(relation);

    return {
      success: true,
      message: "用户成功添加到智能体",
      data: {
        userId: externalUser.id,
        knowledgeBaseId: knowledgeBase.id,
        isAdmin: false, // 默认值，用户不是管理员
      },
    };
  });
