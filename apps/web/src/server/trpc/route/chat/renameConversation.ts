import { EntityManager } from "@mikro-orm/core";
import { TRPCError } from "@trpc/server";
import { ConversationList } from "src/server/db/entities/conversationList";
import { authProcedure } from "src/server/trpc/procedure/base";
import { forkEntityManager } from "src/utils/get-orm";
import { z } from "zod";

// 定义输入模式
export const RenameConversationSchema = z.object({
  conversationId: z.string().min(1, "对话ID不能为空"),
  newName: z.string().min(1, "新名称不能为空").max(100, "新名称不能超过100个字符"),
});

// 定义响应模式
export const RenameConversationResponseSchema = z.object({
  status: z.string(),
  message: z.string(),
});

// 创建重命名对话的后端函数
export const renameConversation = authProcedure
  .meta({
    openapi: {
      method: "PATCH",
      path: "/conversation/rename",
      tags: ["conversation"],
      summary: "重命名指定对话",
    },
  })
  .input(RenameConversationSchema)
  .output(RenameConversationResponseSchema)
  .mutation(async ({ input, ctx: { user } }) => {
    const em: EntityManager = await forkEntityManager();

    // 验证用户是否存在
    if (!user) {
      throw new TRPCError({ code: "UNAUTHORIZED", message: "用户未认证" });
    }

    // 查询对话，确保对话存在且属于当前用户
    const conversation = await em.findOne(ConversationList, {
      remoteConversationId: input.conversationId,
      userId: user.id, // 确保只能重命名当前用户的对话
    });

    if (!conversation) {
      throw new TRPCError({ code: "NOT_FOUND", message: "对话未找到" });
    }

    // 更新对话名称
    conversation.conversationName = input.newName;

    // 保存修改
    await em.flush();

    // 返回结果
    return {
      status: "success",
      message: "对话重命名成功",
    };
  });
