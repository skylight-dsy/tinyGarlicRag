import { EntityManager } from "@mikro-orm/core";
import { TRPCError } from "@trpc/server";
import { ConversationList } from "src/server/db/entities/conversationList";
import { User } from "src/server/db/entities/user";
import { authProcedure } from "src/server/trpc/procedure/base";
import { forkEntityManager } from "src/utils/getOrm";
import { z } from "zod";

// 接受字段
export const CreateConversationWithModelSchema = z.object({
  conversationName: z.string().min(1, "会话名称不能为空"),
  llm_id: z.string().default("deepseek-v3"), // 默认模型
});

// 定义响应模式
export const CreateConversationWithModelResponseSchema = z.object({
  status: z.string(),
  message: z.string(),
  conversationId: z.string(),
  token: z.string(),
  dialogID: z.string(),
  createTime: z.date(),
  llmId: z.string(),
  isDirectModelConversation: z.boolean(),
});

// 使用 authProcedure 创建会话的后端函数
export const createConversationWithModel = authProcedure
  .meta({
    openapi: {
      method: "POST",
      path: "/conversation/create",
      tags: ["conversation"],
      summary: "创建新的会话",
    },
  })
  .input(CreateConversationWithModelSchema)
  .output(CreateConversationWithModelResponseSchema)
  .mutation(async ({ input, ctx: { user } }) => {
    const em: EntityManager = await forkEntityManager();

    // 验证用户是否存在
    const foundUser = await em.findOne(User, { id: user?.id });
    if (!foundUser) {
      throw new TRPCError({ code: "NOT_FOUND", message: "用户未找到" });
    }

    // 根据当前时间和随机数生成唯一的 conversationId
    const generateUniqueId = () => {
      const timestamp = Date.now(); // 当前时间戳（毫秒）
      const randomPart = Math.random().toString(36).substring(2, 15); // 随机部分
      return `${timestamp}-${randomPart}`;
    };

    const conversationId = generateUniqueId();
    const dialogID = generateUniqueId();

    // 保存会话到数据库
    const newConversation = new ConversationList({
      knowledgeBaseId: undefined, // 智能体 ID 未定义
      conversationName: input.conversationName,
      userId: foundUser.id,
      createTime: new Date(),
      remoteConversationId: conversationId, // 保存对话 ID
      apiKey: "123456", // 保存 API Key
      dialogID: dialogID,
      llmId: input.llm_id,
      isDirectModelConversation: true, // 标记为直接与大模型对话
    });

    await em.persistAndFlush(newConversation);

    // 返回结果
    return {
      status: "success",
      message: "会话创建成功",
      conversationId: conversationId,
      dialogID: dialogID,
      token: "123456",
      createTime: new Date(),
      llmId: input.llm_id,
      isDirectModelConversation: true,
    };
  });
