import { EntityManager } from "@mikro-orm/core";
import { TRPCError } from "@trpc/server";
import { UserConversationEssay } from "src/server/db/entities/userConversationEssays";
import { UserConversations } from "src/server/db/entities/userConversations";
import { authProcedure } from "src/server/trpc/procedure/base";
import { forkEntityManager } from "src/utils/getOrm";
import { z } from "zod";

// 输入
export const GetEssaySchema = z.object({
  messageId: z.number().int().min(1, "messageId不能为空"),
});

// 输出
export const GetEssayResponseSchema = z.object({
  essay: z.string(),
});

export const getEssay = authProcedure
  .meta({
    openapi: {
      method: "GET",
      path: "/conversation/get-essay",
      tags: ["conversation"],
      summary: "获取对话生成的文档",
    },
  })
  .input(GetEssaySchema)
  .output(GetEssayResponseSchema)
  .query(async ({ input, ctx }) => {
    const em: EntityManager = await forkEntityManager();

    // 查找对话并校验归属权限
    const conversation = await em.findOne(UserConversations, {
      id: input.messageId,
      user: ctx.user?.id,
    });
    if (!conversation) {
      throw new TRPCError({ code: "NOT_FOUND", message: "未找到对应对话或无权限" });
    }

    // 查找文章
    const essay = await em.findOne(UserConversationEssay, { conversation });
    if (!essay) {
      throw new TRPCError({ code: "NOT_FOUND", message: "未找到对应文章" });
    }

    return { essay: essay.essay };
  });
