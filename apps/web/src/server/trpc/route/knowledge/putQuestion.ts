import { EntityManager } from "@mikro-orm/core";
import { TRPCError } from "@trpc/server";
import { KnowledgeBase } from "src/server/db/entities/knowledgeBase"; // 引入 KnowledgeBase 实体
import { User } from "src/server/db/entities/user"; // 引入相关实体
import { UserConversation } from "src/server/db/entities/userConversations";
import { authProcedure } from "src/server/trpc/procedure/base";
import { forkEntityManager } from "src/utils/get-orm";
import { z } from "zod";

// 定义输入模式
export const SaveUserConversationSchema = z.object({
  knowledgeBaseName: z.string(), // 知识库名称
  question: z.string(), // 用户提问
  answer: z.string(), // AI 回答
});

// 定义响应模式
export const SaveUserConversationResponseSchema = z.object({
  status: z.string(),
  message: z.string(),
});

// 使用 authProcedure 创建路由
export const saveUserConversation = authProcedure
  .meta({
    openapi: {
      method: "POST",
      path: "/conversations/save",
      tags: ["conversations"],
      summary: "保存用户对话记录",
    },
  })
  .input(SaveUserConversationSchema)
  .output(SaveUserConversationResponseSchema)
  .mutation(async ({ input, ctx: { user } }) => {
    const em: EntityManager = await forkEntityManager();

    // 验证用户是否存在
    const foundUser = await em.findOne(User, { id: user?.id });
    if (!foundUser) {
      throw new TRPCError({ code: "NOT_FOUND", message: "用户未找到" });
    }

    // 验证知识库是否存在
    const knowledgeBase = await em.findOne(KnowledgeBase, { name: input.knowledgeBaseName });
    if (!knowledgeBase) {
      throw new TRPCError({ code: "NOT_FOUND", message: "知识库未找到" });
    }

    // 创建 UserConversation 实例
    const newConversation = new UserConversation({
      user: foundUser,
      knowledgeBaseName: input.knowledgeBaseName,
      knowledgeBaseID: knowledgeBase.id, // 添加 knowledgeBaseID
      question: input.question,
      answer: input.answer,
    });

    // 将对话记录保存到数据库
    await em.persistAndFlush(newConversation);

    return {
      status: "success",
      message: "对话记录已成功保存",
    };
  });
