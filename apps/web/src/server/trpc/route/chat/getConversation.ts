import { EntityManager } from "@mikro-orm/core";
import { TRPCError } from "@trpc/server";
import { ConversationList } from "src/server/db/entities/conversationList";
import { authProcedure } from "src/server/trpc/procedure/base";
import { forkEntityManager } from "src/utils/getOrm";
import { z } from "zod";

// 定义输入模式，包含 knowledgeBaseId
export const GetUserConversationsSchema = z.object({
  knowledgeBaseId: z.union([z.number().min(1, "智能体ID不能为空"), z.array(z.number().min(1))]),
});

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

    // 统一处理，转为数组
    const kbIds = Array.isArray(input.knowledgeBaseId)
      ? input.knowledgeBaseId
      : [input.knowledgeBaseId];

    const results = await Promise.all(
      kbIds.map(async (kbId) => {
        const conversations = await em.find(ConversationList, {
          knowledgeBaseId: kbId,
          userId: user.id,
        });

        const conversationData = await Promise.all(
          conversations
            .filter((conversation) =>
              conversation.remoteConversationId !== undefined && conversation.apiKey !== undefined)
            .map(async (conversation) => {
              const sql = `
                SELECT COUNT(*) AS count
                FROM user_conversations
                WHERE conversation_id = ?
              `;
              const rows = await em.getConnection().execute(sql, [conversation.remoteConversationId]);
              const messageCount = rows[0]?.count || 0;

              return {
                id: conversation.remoteConversationId!,
                name: conversation.conversationName,
                createTime: conversation.createTime,
                updateTime: conversation.updateTime,
                apiKey: conversation.apiKey!,
                dialogId: conversation.dialogID,
                llmId: conversation.llmId || null,
                isDirectModelConversation: conversation.isDirectModelConversation,
                isFavorite: conversation.isFavorite,
                count: messageCount, // 添加消息数量
              };
            }),
        );

        return {
          knowledgeBaseId: kbId,
          data: conversationData,
        };
      }),
    );

    return {
      status: "success",
      data: results,
    };
  });
