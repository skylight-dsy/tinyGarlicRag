import { EntityManager } from "@mikro-orm/core";
import { TRPCError } from "@trpc/server";
import { ConversationList } from "src/server/db/entities/conversationList";
import { KnowledgeBase } from "src/server/db/entities/knowledgeBase";
import { User } from "src/server/db/entities/user";
import { authProcedure } from "src/server/trpc/procedure/base";
import { forkEntityManager } from "src/utils/getOrm";
import { z } from "zod";

export const DeleteUserConversationsInKnowledgeBaseInput = z.object({
  knowledgeBaseId: z.number().min(1),
});

export const deleteUserConversationsInKnowledgeBase = authProcedure
  .meta({
    openapi: {
      method: "POST",
      path: "/knowledge-base/delete-user-conversations",
      tags: ["knowledge-base"],
      summary: "删除某知识库下某用户的所有对话",
    },
  })
  .input(DeleteUserConversationsInKnowledgeBaseInput)
  .mutation(async ({ input, ctx: { user } }) => {
    const em: EntityManager = await forkEntityManager();


    // 1. 校验知识库和目标用户存在
    const knowledgeBase = await em.findOne(KnowledgeBase, { id: input.knowledgeBaseId });
    const targetUser = await em.findOne(User, { id: user?.id });
    if (!knowledgeBase || !targetUser) {
      throw new TRPCError({ code: "NOT_FOUND", message: "知识库或目标用户未找到" });
    }

    // 2. 查询并删除所有对话
    const conversations = await em.find(ConversationList, {
      knowledgeBaseId: input.knowledgeBaseId,
      userId: targetUser.id,
    });

    if (conversations.length === 0) {
      return {
        status: "success",
        message: "该用户在该知识库下没有对话记录，无需删除。",
        deletedCount: 0,
      };
    }

    for (const conv of conversations) {
      em.remove(conv);
    }
    await em.flush();

    return {
      status: "success",
      message: `已删除用户 ${targetUser.name} 在知识库 ${knowledgeBase.name} 下的所有对话（共${conversations.length}条）。`,
      deletedCount: conversations.length,
    };
  });
