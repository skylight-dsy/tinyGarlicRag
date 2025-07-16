import { EntityManager } from "@mikro-orm/core";
import { TRPCError } from "@trpc/server";
import { ConversationList } from "src/server/db/entities/conversationList";
import { KnowledgeBase } from "src/server/db/entities/knowledgeBase";
import { User } from "src/server/db/entities/user";
import { authProcedure } from "src/server/trpc/procedure/base";
import { forkEntityManager } from "src/utils/getOrm";
import { z } from "zod";

// 输入
export const CreateReportConversationSchema = z.object({
  conversationName: z.string().default("智慧报告对话"),
  llmId: z.string().default("deepseek-v3"),
});

// 输出
export const CreateReportConversationResponseSchema = z.object({
  status: z.string(),
  message: z.string(),
  conversationId: z.string(),
  token: z.string(),
  dialogID: z.string(),
  createTime: z.date(),
  llmId: z.string(),
  isDirectModelConversation: z.boolean(),
  knowledgeBaseId: z.number(),
});

export const createReportConversation = authProcedure
  .meta({
    openapi: {
      method: "POST",
      path: "/conversation/create-report",
      tags: ["conversation"],
      summary: "为智慧报告创建新的会话",
    },
  })
  .input(CreateReportConversationSchema)
  .output(CreateReportConversationResponseSchema)
  .mutation(async ({ input, ctx: { user } }) => {
    const em: EntityManager = await forkEntityManager();

    // 1. 验证用户
    const foundUser = await em.findOne(User, { id: user?.id });
    if (!foundUser) {
      throw new TRPCError({ code: "NOT_FOUND", message: "用户未找到" });
    }

    // 2. 查找智慧报告智能体
    const reportKb = await em.findOne(KnowledgeBase, { name: "智慧报告" });
    if (!reportKb) {
      throw new TRPCError({ code: "NOT_FOUND", message: "未找到智慧报告智能体" });
    }

    // 3. 请求远程接口获取 dialogID
    const remoteUrl = process.env.REMOTE_URL + "/v1/dialog/set";
    const dialogPayload = {
      name: input.conversationName,
      kb_ids: [reportKb.knowledgeBaseId], // 假设 knowledgeBaseId 是远端需要的
      llm_id: input.llmId,
      // 其它参数按需补充
    };
    const dialogResp = await fetch(remoteUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(dialogPayload),
    });
    if (!dialogResp.ok) {
      throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "远程Dialog创建失败" });
    }
    const dialogJson = await dialogResp.json();
    const dialogID = dialogJson?.data?.id;
    if (!dialogID) {
      throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "远程DialogID获取失败" });
    }

    // 4. 生成唯一会话ID
    const conversationId = `${Date.now()}-${Math.random().toString(36).substring(2, 15)}`;

    // 5. 保存会话
    const newConversation = new ConversationList({
      knowledgeBaseId: reportKb.id,
      conversationName: input.conversationName,
      userId: foundUser.id,
      createTime: new Date(),
      remoteConversationId: conversationId,
      apiKey: process.env.CONVERSATION_API_KEY ?? "123456",
      dialogID: dialogID, // 用远程返回的
      llmId: input.llmId,
      isDirectModelConversation: false,
    });
    await em.persistAndFlush(newConversation);

    // 6. 返回
    return {
      status: "success",
      message: "智慧报告会话创建成功",
      conversationId,
      dialogID,
      token: process.env.CONVERSATION_API_KEY ?? "123456",
      createTime: new Date(),
      llmId: input.llmId,
      isDirectModelConversation: false,
      knowledgeBaseId: reportKb.id,
    };
  });
