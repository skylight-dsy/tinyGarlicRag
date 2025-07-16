import { EntityManager } from "@mikro-orm/core";
import { TRPCError } from "@trpc/server";
import { UserConversations } from "src/server/db/entities/userConversations";
import { authProcedure } from "src/server/trpc/procedure/base";
import { forkEntityManager } from "src/utils/getOrm";
import { z } from "zod";

export const UpdateReportOutlineItemSchema = z.object({
  conversationId: z.string().min(1, "conversationId不能为空"),
  index: z.number().int().min(0, "index必须为非负整数"),
  outlineItem: z.object({
    title: z.string(),
    sections: z.array(
      z.object({
        title: z.string(),
        content: z.string(),
      }),
    ),
  }),
});

export const UpdateReportOutlineItemResponseSchema = z.object({
  status: z.string(),
  message: z.string(),
});


export const updateReportOutlineItem = authProcedure
  .meta({
    openapi: {
      method: "POST",
      path: "/conversation/update-report-outline-item",
      tags: ["conversation"],
      summary: "更新某条对话下指定index的大纲内容",
    },
  })
  .input(UpdateReportOutlineItemSchema)
  .output(UpdateReportOutlineItemResponseSchema)
  .mutation(async ({ input, ctx: { user } }) => {
    const em: EntityManager = await forkEntityManager();

    // 找到该 conversationId 下最新一条 UserConversations
    const conversation = await em.findOne(
      UserConversations,
      {
        conversationId: input.conversationId,
        user: user.id,
      },
      { orderBy: { createTime: "desc" } },
    );

    if (!conversation) {
      throw new TRPCError({ code: "NOT_FOUND", message: "未找到对应会话" });
    }

    // 检查report和outline
    if (!conversation.report || !Array.isArray(conversation.report.outline)) {
      throw new TRPCError({ code: "BAD_REQUEST", message: "该对话没有大纲可更新" });
    }

    // 检查index合法性
    if (input.index < 0 || input.index >= conversation.report.outline.length) {
      throw new TRPCError({ code: "BAD_REQUEST", message: "index超出大纲范围" });
    }

    // 更新指定大纲内容
    conversation.report.outline[input.index] = input.outlineItem;
    await em.persistAndFlush(conversation);

    return {
      status: "success",
      message: "大纲内容已更新",
    };
  });
