import { EntityManager } from "@mikro-orm/core";
import { TRPCError } from "@trpc/server";
import { ConversationList } from "src/server/db/entities/conversationList";
import { authProcedure } from "src/server/trpc/procedure/base";
import { forkEntityManager } from "src/utils/getOrm";
import { z } from "zod";

// 定义输入模式
export const RemoveFavoriteConversationSchema = z.object({
  remoteConversationId: z.string(), // 对话的唯一标识符
});

// 取消收藏的 API
export const removeFavoriteConversation = authProcedure
  .meta({
    openapi: {
      method: "POST",
      path: "/conversations/favorites/remove",
      tags: ["conversation"],
      summary: "从收藏中移除对话",
    },
  })
  .input(RemoveFavoriteConversationSchema)
  .mutation(async ({ input }) => {
    const em: EntityManager = await forkEntityManager();

    // 查找指定对话
    const conversation = await em.findOne(ConversationList, {
      remoteConversationId: input.remoteConversationId,
    });

    if (!conversation) {
      throw new TRPCError({
        code: "NOT_FOUND",
        message: "Conversation not found or you don't have access to it.",
      });
    }

    // 更新收藏状态
    conversation.isFavorite = false;
    await em.flush();

    return {
      status: "success",
      message: "Conversation removed from favorites.",
    };
  });
