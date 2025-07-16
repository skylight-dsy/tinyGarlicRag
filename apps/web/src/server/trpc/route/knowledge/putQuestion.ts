import { EntityManager, t } from "@mikro-orm/core";
import { TRPCError } from "@trpc/server";
import { KnowledgeBase } from "src/server/db/entities/knowledgeBase"; // 引入 KnowledgeBase 实体
import { User } from "src/server/db/entities/user"; // 引入相关实体
import { UserConversations } from "src/server/db/entities/userConversations";
import { authProcedure } from "src/server/trpc/procedure/base";
import { forkEntityManager } from "src/utils/getOrm";
import { z } from "zod";


// 定义 Report 的 zod schema
const ReportSectionSchema = z.object({
  title: z.string(),
  content: z.string(),
});
const ReportOutlineItemSchema = z.object({
  title: z.string(),
  sections: z.array(ReportSectionSchema),
});
const ReportSchema = z.object({
  outline: z.array(ReportOutlineItemSchema),
});

// 定义查询参数 Schema
export const GetConversationSchema = z.object({
  conversationId: z.string(), // 需要查询的对话 ID
});


// 定义输入模式
export const SaveUserConversationSchema = z.object({
  knowledgeBaseName: z.string(),
  question: z.string(),
  answer: z.string(),
  conversationId: z.string(),
  think: z.string().optional(),
  thinkTime: z.number().optional(),
  docs: z
    .array(
      z.object({
        content_ltks: z.string().nullable(),
        img_id: z.string().nullable(),
        image_base64: z.string().nullable(),
        docName: z.string(),
        kb_name: z.string().optional(),
        chunk_name: z.string(),
      }),
    )
    .optional(),
  fileNames:  z.array(
    z.object({
      fileName: z.string(),
      url: z.string().optional(),
    }),
  ).optional(),
  report: ReportSchema.optional(),
});

// 定义响应模式
export const SaveUserConversationResponseSchema = z.object({
  id: z.number(),
  status: z.string(),
  message: z.string(),
});

// 使用 authProcedure 创建路由
export const saveUserConversation = authProcedure
  .meta({
    openapi: { method: "POST", path: "/conversations/save", tags: ["conversations"], summary: "保存用户对话记录" },
  })
  .input(SaveUserConversationSchema)
  .output(SaveUserConversationResponseSchema)
  .mutation(async ({ input, ctx: { user } }) => {
    const em: EntityManager = await forkEntityManager();

    const foundUser = await em.findOne(User, { id: user?.id });
    if (!foundUser) {
      throw new TRPCError({ code: "NOT_FOUND", message: "用户未找到" });
    }

    let knowledgeBase: KnowledgeBase | null = null;
    if (input.knowledgeBaseName) {
      knowledgeBase = await em.findOne(KnowledgeBase, { name: input.knowledgeBaseName });
      if (!knowledgeBase) {
        throw new TRPCError({ code: "NOT_FOUND", message: "智能体未找到" });
      }
    }

    const newConversation = new UserConversations({
      user: foundUser,
      knowledgeBase: knowledgeBase || null,
      question: input.question,
      answer: input.answer,
      conversationId: input.conversationId,
      think: input.think,
      thinkTime: input.thinkTime,
      docs: input.docs?.map((doc) => ({
        ...doc,
        kb_name: doc.kb_name ?? "",
      })),
      fileNames: input.fileNames ?? [],
      report: input.report ?? undefined, // 新增
    });

    await em.persistAndFlush(newConversation);

    return {
      id: newConversation.id,
      status: "success",
      message: "对话记录已成功保存",
    };
  });
