import { EntityManager } from "@mikro-orm/core";
import { TRPCError } from "@trpc/server";
import { UserConversations } from "src/server/db/entities/userConversations";
import { authProcedure } from "src/server/trpc/procedure/base";
import { forkEntityManager } from "src/utils/getOrm";
import { z } from "zod";

export const SaveReportSchema = z.object({
  messageId: z.number().int(),
  report: z.object({
    outline: z.array(
      z.object({
        title: z.string(),
        sections: z.array(
          z.object({
            title: z.string(),
            content: z.string(),
            subSections: z.array(
              z.object({
                title: z.string(),
                content: z.string(),
              }),
            ).optional(),
          }),
        ),
      }),
    ),
  }),
});

export const SaveReportResponseSchema = z.object({
  success: z.boolean(),
});

export const saveReport = authProcedure
  .meta({
    openapi: {
      method: "POST",
      path: "/conversation/save-report",
      tags: ["conversation"],
      summary: "保存对话结构化大纲（report）",
    },
  })
  .input(SaveReportSchema)
  .output(SaveReportResponseSchema)
  .mutation(async ({ input, ctx }) => {
    const em: EntityManager = await forkEntityManager();

    // 类型收窄，防止 ctx.user 为 undefined
    if (!ctx.user) {
      throw new TRPCError({ code: "UNAUTHORIZED", message: "未登录" });
    }

    // 1. 查找对应的对话，并校验归属
    const conversation = await em.findOne(UserConversations, {
      id: input.messageId,
      user: ctx.user.id, // 权限校验：只能操作自己的 conversation
    });
    if (!conversation) {
      throw new TRPCError({ code: "NOT_FOUND", message: "未找到对应对话或无权限" });
    }

    // 2. 更新 report 字段
    conversation.report = input.report;
    await em.persistAndFlush(conversation);

    return { success: true };
  });
