import { EntityManager } from "@mikro-orm/core";
import { ConversationList } from "src/server/db/entities/conversationList";
import { authProcedure } from "src/server/trpc/procedure/base";
import { forkEntityManager } from "src/utils/getOrm";
import { z } from "zod";

// 返回值 schema，可根据需要调整
export const ClearAllDirectModelConversationsResponseSchema = z.object({
  status: z.string(),
  clearedCount: z.number(),
});

export const clearAllDirectModelConversations = authProcedure
  .meta({
    openapi: {
      method: "POST",
      path: "/conversation/direct-model/clear-all",
      tags: ["conversation"],
      summary: "清空当前用户所有与大模型相关的对话",
    },
  })
  // 无需 .input()
  .output(ClearAllDirectModelConversationsResponseSchema)
  .mutation(async ({ ctx: { user } }) => {
    const em: EntityManager = await forkEntityManager();

    // 查找所有属于该用户、且 isDirectModelConversation = true 的对话
    const conversations = await em.find(
      ConversationList,
      { userId: user!.id, isDirectModelConversation: true },
    );

    // 记录清空数量
    const clearedCount = conversations.length;

    // 批量删除
    if (clearedCount > 0) {
      await em.removeAndFlush(conversations);
    }

    return {
      status: "success",
      clearedCount,
    };
  });
