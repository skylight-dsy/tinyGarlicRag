import { EntityManager } from "@mikro-orm/core";
import { TRPCError } from "@trpc/server";
import { KnowledgeBase } from "src/server/db/entities/knowledgeBase";
import { KnowledgeBaseUserRelation } from "src/server/db/entities/knowledgeBaseUserRelation";
import { User } from "src/server/db/entities/user";
import { authProcedure } from "src/server/trpc/procedure/base";
import { forkEntityManager } from "src/utils/get-orm";
import { z } from "zod";

// 定义添加外部用户到知识库的输入模式
export const AddUserToKnowledgeBaseInput = z.object({
  knowledgeBaseId: z.number().min(1), // 知识库ID，必须大于等于1
  userId: z.number().min(1), // 用户ID，不能为空
});

// 定义添加外部用户到知识库的输出模式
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
      summary: "将外部用户添加到知识库",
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

    // 检查用户是否已经是该知识库的成员
    const existingRelation = await em.findOne(KnowledgeBaseUserRelation, {
      knowledgeBase,
      user: externalUser,
    });

    if (existingRelation) {
      throw new TRPCError({ code: "BAD_REQUEST", message: "用户已存在于该知识库中" });
    }

    // 创建新的用户与知识库的关系，并默认将其设置为普通用户
    const relation = new KnowledgeBaseUserRelation({
      knowledgeBase,
      user: externalUser,
      isAdmin: false, // 默认用户为普通成员
    });

    // 保存到数据库
    await em.persistAndFlush(relation);

    return {
      success: true,
      message: "用户成功添加到知识库",
      data: {
        userId: externalUser.id,
        knowledgeBaseId: knowledgeBase.id,
        isAdmin: false, // 默认值，用户不是管理员
      },
    };
  });
