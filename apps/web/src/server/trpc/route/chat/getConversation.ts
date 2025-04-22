import { EntityManager } from "@mikro-orm/core";
import { TRPCError } from "@trpc/server";
import { ConversationList } from "src/server/db/entities/conversationList";
import { authProcedure } from "src/server/trpc/procedure/base";
import { forkEntityManager } from "src/utils/getOrm";
import { z } from "zod";

// 定义输入模式，包含 knowledgeBaseId
export const GetUserConversationsSchema = z.object({
  knowledgeBaseId: z.number().min(1, "智能体ID不能为空"),
});

// 获取用户在特定智能体中的对话列表
export const getUserConversationsInKnowledgeBase = authProcedure
  .meta({
    openapi: {
      method: "GET",
      path: "/knowledge-base/{knowledgeBaseId}/conversations",
      tags: ["conversation"],
      summary: "获取用户在指定智能体中的对话列表",
    },
  })
  .input(GetUserConversationsSchema)
  .query(async ({ input, ctx: { user } }) => {
    const em: EntityManager = await forkEntityManager();

    // 验证用户是否存在
    if (!user) {
      throw new TRPCError({ code: "UNAUTHORIZED", message: "用户未认证" });
    }

    // 查询特定智能体和用户的所有对话
    const conversations = await em.find(ConversationList, {
      knowledgeBaseId: input.knowledgeBaseId,
      userId: user.id,
    });

    // 过滤掉 remoteConversationId 或 apiKey 为 undefined 的对话，并将结果格式化为所需的数据结构
    const conversationData = conversations
      .filter((conversation) => conversation.remoteConversationId !== undefined && conversation.apiKey !== undefined)
      .map((conversation) => ({
        id: conversation.remoteConversationId!, // 返回对话的远程 ID
        name: conversation.conversationName, // 返回对话名称
        createTime: conversation.createTime, // 返回对话创建时间
        apiKey: conversation.apiKey!, // 返回 API key
        dialogId: conversation.dialogID, // 返回 dialogId
        llmId: conversation.llmId || null, // 返回 llmId（如果存在）
        isDirectModelConversation: conversation.isDirectModelConversation, // 返回是否直接与大模型对话
      }));

    return {
      status: "success",
      data: conversationData,
    };
  });
