import { EntityManager } from "@mikro-orm/core";
import { TRPCError } from "@trpc/server";
import { UserConversations } from "src/server/db/entities/userConversations";
import { authProcedure } from "src/server/trpc/procedure/base";
import { forkEntityManager } from "src/utils/getOrm";
import { z } from "zod";

// 定义更新请求参数 Schema
export const UpdateLikedSchema = z.object({
  id: z.number(), // 需要更新的对话记录 ID
  disliked: z.optional(z.number()), // 需要设置dislike的值
});

// 定义响应 Schema
export const UpdateLikedResponseSchema = z.object({
  status: z.string(),
  message: z.string(),
});

// 创建 tRPC mutation 端点
export const updateUserConversation = authProcedure
  .meta({
    openapi: {
      method: "POST",
      path: "/conversations/update",
      tags: ["conversations"],
      summary: "根据 id 更新 disliked 字段",
    },
  })
  .input(UpdateLikedSchema)
  .output(UpdateLikedResponseSchema)
  .mutation(async ({ input }) => {
    const em: EntityManager = await forkEntityManager();

    const { id, disliked } = input;

    // 查询需要更新的对话记录
    const conversation = await em.findOne(UserConversations, { id });

    if (!conversation) {
      throw new TRPCError({ code: "NOT_FOUND", message: "对话记录未找到" });
    }

    // 更新 disliked 字段
    conversation.disliked = disliked;

    // 保存更改
    await em.flush();

    return { status: "success", message: "disliked 字段已更新" };
  });
