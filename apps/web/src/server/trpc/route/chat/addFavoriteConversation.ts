import { EntityManager } from "@mikro-orm/core";
import { ConversationList } from "src/server/db/entities/conversationList";
import { authProcedure } from "src/server/trpc/procedure/base";
import { forkEntityManager } from "src/utils/getOrm";
import { z } from "zod";

// 定义输入模式
export const AddFavoriteConversationSchema = z.object({
  remoteConversationId: z.string(), // 对话的唯一标识符
});

// 添加收藏的 API
export const addFavoriteConversation = authProcedure
  .meta({
    openapi: {
      method: "POST",
      path: "/conversations/favorites/add",
      tags: ["conversation"],
      summary: "添加对话到收藏",
    },
  })
  .input(AddFavoriteConversationSchema)
  .mutation(async ({ input }) => {
    const em: EntityManager = await forkEntityManager();

    // 查找指定对话
    const conversation = await em.findOne(ConversationList, {
      remoteConversationId: input.remoteConversationId,
    });

    if (!conversation) {
      throw new Error("Conversation not found or you don't have access to it.");
    }

    // 更新收藏状态
    conversation.isFavorite = true;
    await em.flush();

    return {
      status: "success",
      message: "Conversation added to favorites.",
    };
  });
