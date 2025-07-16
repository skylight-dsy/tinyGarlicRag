import { EntityManager } from "@mikro-orm/core";
import { TRPCError } from "@trpc/server";
import { UserConversationEssay } from "src/server/db/entities/userConversationEssays";
import { UserConversations } from "src/server/db/entities/userConversations";
import { authProcedure } from "src/server/trpc/procedure/base";
import { forkEntityManager } from "src/utils/getOrm";
import { z } from "zod";

export const SaveEssaySchema = z.object({
  messageId: z.number().int().min(1, "messageId不能为空"),
  essay: z.string().min(1, "生成文档内容不能为空"),
});

export const SaveEssayResponseSchema = z.object({
  success: z.boolean(),
});

export const saveEssay = authProcedure
  .meta({
    openapi: {
      method: "POST",
      path: "/conversation/save-essay",
      tags: ["conversation"],
      summary: "保存对话生成的文档",
    },
  })
  .input(SaveEssaySchema)
  .output(SaveEssayResponseSchema)
  .mutation(async ({ input }) => {
    const em: EntityManager = await forkEntityManager();

    // 1. 查找对应的对话
    const conversation = await em.findOne(UserConversations, { id: input.messageId });
    if (!conversation) {
      throw new TRPCError({ code: "NOT_FOUND", message: "未找到对应对话" });
    }

    // 2. 查找是否已有essay
    let essay = await em.findOne(UserConversationEssay, { conversation });
    if (essay) {
      // 已有则覆盖
      essay.essay = input.essay;
      await em.persistAndFlush(essay);
    } else {
      // 没有则新建
      essay = new UserConversationEssay({
        conversation,
        essay: input.essay,
      });
      await em.persistAndFlush(essay);
    }

    return { success: true };
  });
