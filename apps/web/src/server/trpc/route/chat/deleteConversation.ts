import { EntityManager } from "@mikro-orm/core";
import { TRPCError } from "@trpc/server";
import { ConversationList } from "src/server/db/entities/conversationList";
import { authProcedure } from "src/server/trpc/procedure/base";
import { forkEntityManager } from "src/utils/get-orm";
import { z } from "zod";

// 定义输入模式
export const DeleteConversationSchema = z.object({
  conversationId: z.string().min(1, "对话ID不能为空"),
});

// 定义响应模式
export const DeleteConversationResponseSchema = z.object({
  status: z.string(),
  message: z.string(),
});

// 创建删除对话的后端函数
export const deleteConversation = authProcedure
  .meta({
    openapi: {
      method: "DELETE",
      path: "/conversation/delete",
      tags: ["conversation"],
      summary: "删除指定对话",
    },
  })
  .input(DeleteConversationSchema)
  .output(DeleteConversationResponseSchema)
  .mutation(async ({ input, ctx: { user } }) => {
    const em: EntityManager = await forkEntityManager();

    // 验证用户是否存在
    if (!user) {
      throw new TRPCError({ code: "UNAUTHORIZED", message: "用户未认证" });
    }

    // 查询对话，确保对话存在且属于当前用户
    const conversation = await em.findOne(ConversationList, {
      remoteConversationId: input.conversationId,
      userId: user.id, // 确保只能删除当前用户的对话
    });

    if (!conversation) {
      throw new TRPCError({ code: "NOT_FOUND", message: "对话未找到" });
    }

    // 删除本地数据库中的记录
    await em.removeAndFlush(conversation);

    // 返回结果
    return {
      status: "success",
      message: "对话删除成功",
    };
  });
