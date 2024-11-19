import { EntityManager } from "@mikro-orm/core";
import { TRPCError } from "@trpc/server";
import { ConversationList } from "src/server/db/entities/conversationList";
import { KnowledgeBase } from "src/server/db/entities/knowledgeBase";
import { authProcedure } from "src/server/trpc/procedure/base";
import { forkEntityManager } from "src/utils/get-orm";
import { z } from "zod";

// 定义输入模式，包含 knowledgeBaseId
export const GetUserConversationsSchema = z.object({
  knowledgeBaseId: z.number().min(1, "知识库ID不能为空"),
});

// 获取用户在特定知识库中的对话列表
export const getUserConversationsInKnowledgeBase = authProcedure
  .meta({
    openapi: {
      method: "GET",
      path: "/knowledge-base/{knowledgeBaseId}/conversations",
      tags: ["conversation"],
      summary: "获取用户在指定知识库中的对话列表",
    },
  })
  .input(GetUserConversationsSchema)
  .query(async ({ input, ctx: { user } }) => {
    const em: EntityManager = await forkEntityManager();

    // 验证用户是否存在
    if (!user) {
      throw new TRPCError({ code: "UNAUTHORIZED", message: "用户未认证" });
    }

    // 查询特定知识库和用户的所有对话
    const conversations = await em.find(ConversationList, {
      knowledgeBaseId: input.knowledgeBaseId,
      userId: user.id,
    });

    // 过滤掉 remoteConversationId 或 apiKey 为 undefined 的对话，并将结果格式化为所需的数据结构
    const conversationData = conversations
      .filter((conversation) => conversation.remoteConversationId !== undefined && conversation.apiKey !== undefined)
      .map((conversation) => ({
        id: conversation.remoteConversationId!,
        name: conversation.conversationName,
        createTime: conversation.createTime,
        apiKey: conversation.apiKey!, // 返回 API key
      }));

    return {
      status: "success",
      data: conversationData,
    };
  });
