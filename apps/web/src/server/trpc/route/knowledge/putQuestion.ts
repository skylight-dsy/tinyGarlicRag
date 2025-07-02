import { EntityManager, t } from "@mikro-orm/core";
import { TRPCError } from "@trpc/server";
import { KnowledgeBase } from "src/server/db/entities/knowledgeBase"; // 引入 KnowledgeBase 实体
import { User } from "src/server/db/entities/user"; // 引入相关实体
import { UserConversations } from "src/server/db/entities/userConversations";
import { authProcedure } from "src/server/trpc/procedure/base";
import { forkEntityManager } from "src/utils/getOrm";
import { z } from "zod";

// 定义输入模式
export const SaveUserConversationSchema = z.object({
  knowledgeBaseName: z.string(), // 智能体名称
  question: z.string(), // 用户提问
  answer: z.string(), // AI 回答
  conversationId: z.string(), // 对话 ID
  think: z.string().optional(), // 思考内容
  thinkTime: z.number().optional(), // 思考时间
  docs: z
    .array(
      z.object({
        content_ltks: z.string().nullable(), // 文本内容
        img_id: z.string().nullable(), // 图像ID
        image_base64: z.string().nullable(), // 图像Base64数据
        docName: z.string(), // 文档名称
        kb_name: z.string().optional(), // 知识库名称
        chunk_name: z.string(), // 文档块名称
      }),
    )
    .optional(), // 新增字段：文档数组
  fileNames: z.array(
    z.object({
      fileName: z.string(),
      url: z.string().optional(),
    }),
  ).optional(),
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
    openapi: {
      method: "POST",
      path: "/conversations/save",
      tags: ["conversations"],
      summary: "保存用户对话记录",
    },
  })
  .input(SaveUserConversationSchema)
  .output(SaveUserConversationResponseSchema)
  .mutation(async ({ input, ctx: { user } }) => {
    const em: EntityManager = await forkEntityManager();

    // 验证用户是否存在
    const foundUser = await em.findOne(User, { id: user?.id });
    if (!foundUser) {
      throw new TRPCError({ code: "NOT_FOUND", message: "用户未找到" });
    }

    let knowledgeBase: KnowledgeBase | null = null;

    // 如果提供了 knowledgeBaseName，则尝试查找对应的智能体
    if (input.knowledgeBaseName) {
      knowledgeBase = await em.findOne(KnowledgeBase, { name: input.knowledgeBaseName });
      if (!knowledgeBase) {
        throw new TRPCError({ code: "NOT_FOUND", message: "智能体未找到" });
      }
    }
    // 创建 UserConversations 实例
    const newConversation = new UserConversations({
      user: foundUser,
      knowledgeBase: knowledgeBase || null, // 如果没有智能体，将其设置为 null
      question: input.question,
      answer: input.answer,
      conversationId: input.conversationId,
      think: input.think,
      thinkTime: input.thinkTime,
      docs: input.docs?.map((doc) => ({
        ...doc,
        kb_name: doc.kb_name ?? "", // Ensure kb_name is set to an empty string if undefined
      })), // 处理新增的 docs 字段
      fileNames: input.fileNames ?? [],
    });

    // 将对话记录保存到数据库
    await em.persistAndFlush(newConversation);

    return {
      id: newConversation.id,
      status: "success",
      message: "对话记录已成功保存",
    };
  });
