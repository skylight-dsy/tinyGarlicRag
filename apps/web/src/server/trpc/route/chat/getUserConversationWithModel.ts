import { EntityManager } from "@mikro-orm/core";
import { ConversationList } from "src/server/db/entities/conversationList";
import { authProcedure } from "src/server/trpc/procedure/base";
import { forkEntityManager } from "src/utils/getOrm";
import { z } from "zod";

// 定义输入模式（无需额外参数）
export const GetUserDirectModelConversationsSchema = z.object({});

// 获取用户所有与大模型相关的对话
export const getUserDirectModelConversations = authProcedure
  .meta({
    openapi: {
      method: "GET",
      path: "/conversations/direct-model",
      tags: ["conversation"],
      summary: "获取用户所有与大模型相关的对话",
    },
  })
  .input(GetUserDirectModelConversationsSchema)
  .query(async ({ ctx: { user } }) => {
    const em: EntityManager = await forkEntityManager();

    // 查询用户所有与大模型相关的对话（knowledgeBaseId 为 null 且 isDirectModelConversation 为 true）
    const conversations = await em.find(ConversationList, {
      knowledgeBaseId: null, // 仅查找 knowledgeBaseId 为 null 的记录
      userId: user.id,
      isDirectModelConversation: true, // 仅查找直接与大模型对话的记录
    });

    // 格式化返回数据
    const conversationData = conversations
      .filter((conversation) => conversation.remoteConversationId !== undefined && conversation.apiKey !== undefined)
      .map((conversation) => ({
        id: conversation.remoteConversationId!, // 返回对话的远程 ID
        name: conversation.conversationName, // 返回对话名称
        apiKey: conversation.apiKey!, // 返回 API Key
        dialogID: conversation.dialogID, // 返回对话唯一标识符（可选）
        llmId: conversation.llmId || null, // 返回大模型 ID（如果存在）
        isDirectModelConversation: conversation.isDirectModelConversation, // 是否直接与大模型对话
        createTime: conversation.createTime ?? new Date(),
        updateTime: conversation.updateTime ?? new Date(),
      }));

    return {
      status: "success",
      data: conversationData,
    };
  });
