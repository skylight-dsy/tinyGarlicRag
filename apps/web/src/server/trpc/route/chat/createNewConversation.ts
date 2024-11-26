import { EntityManager } from "@mikro-orm/core";
import { TRPCError } from "@trpc/server";
import fetch from "node-fetch";
import { ConversationList } from "src/server/db/entities/conversationList";
import { KnowledgeBase } from "src/server/db/entities/knowledgeBase";
import { Role, User } from "src/server/db/entities/user";
import { authProcedure } from "src/server/trpc/procedure/base";
import { forkEntityManager } from "src/utils/get-orm";
import { z } from "zod";

// 更新输入模式
export const CreateConversationSchema = z.object({
  knowledgeBaseId: z.number().min(1, "知识库ID不能为空"),
  conversationName: z.string().min(1, "会话名称不能为空"),
  top_n: z.number().default(6),
  top_k: z.number().default(1024),
  similarity_threshold: z.number().default(0.1),
  vector_similarity_weight: z.number().default(0.3),
});

// 定义响应模式
export const CreateConversationResponseSchema = z.object({
  status: z.string(),
  message: z.string(),
  conversationId: z.string(),
  token: z.string(),
});

// 定义远程 API 响应类型
interface RemoteDialogResponse {
  data?: { id: string };
  retcode: number;
  retmsg: string;
}

interface RemoteTokenResponse {
  data?: { token: string };
  retcode: number;
  retmsg: string;
}

interface RemoteConversationResponse {
  data?: { id: string };
  retcode: number;
  retmsg: string;
}

// 使用 authProcedure 创建会话的后端函数
export const createConversation = authProcedure
  .meta({
    openapi: {
      method: "POST",
      path: "/conversation/create",
      tags: ["conversation"],
      summary: "创建新的会话",
    },
  })
  .input(CreateConversationSchema)
  .output(CreateConversationResponseSchema)
  .mutation(async ({ input, ctx: { user } }) => {
    const em: EntityManager = await forkEntityManager();

    // 验证用户是否存在
    const foundUser = await em.findOne(User, { id: user?.id });
    if (!foundUser) {
      throw new TRPCError({ code: "NOT_FOUND", message: "用户未找到" });
    }

    // Step 0: 查找 knowledge_base 表以获取 kb_id
    const knowledgeBase = await em.findOne(KnowledgeBase, { id: input.knowledgeBaseId });
    if (!knowledgeBase) {
      throw new TRPCError({ code: "NOT_FOUND", message: "知识库未找到" });
    }

    const kbId = knowledgeBase.knowledgeBaseId;

    // Step 1: 调用远程服务获取 dialog_id
    const dialogUrl = "http://10.129.227.177:7861/v1/dialog/set";
    const dialogPayload = {
      name: input.conversationName,
      description: "A helpful Dialog",
      kb_ids: [kbId],
      top_n: input.top_n,
      top_k: input.top_k,
      similarity_threshold: input.similarity_threshold,
      vector_similarity_weight: input.vector_similarity_weight,
    };

    const dialogResponse = await fetch(dialogUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(dialogPayload),
    });

    if (!dialogResponse.ok) {
      throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "获取 Dialog ID 失败" });
    }

    const dialogData = (await dialogResponse.json()) as RemoteDialogResponse;
    const dialogId = dialogData.data?.id;
    // const dialogId = "a86580f26a8c11ef9ac50242ac120006";
    if (!dialogId) {
      throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "远程服务返回的 Dialog ID 异常" });
    }

    // Step 2: 使用 dialog_id 获取 API-KEY
    const tokenUrl = "http://10.129.227.177:7861/v1/api/new_token";
    const tokenPayload = { dialog_id: dialogId };

    const tokenResponse = await fetch(tokenUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(tokenPayload),
    });

    if (!tokenResponse.ok) {
      throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "获取 API-KEY 失败" });
    }

    const tokenData = (await tokenResponse.json()) as RemoteTokenResponse;
    const apiKey = tokenData.data?.token;

    if (!apiKey) {
      throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "远程服务返回的 API-KEY 异常" });
    }

    // Step 3: 使用 API Key 创建对话
    // const conversationUrl = "http://10.129.227.177:7861/v1/api/new_conversation";
    // const conversationResponse = await fetch(conversationUrl, {
    //   method: "GET",
    //   headers: {
    //     Authorization: `Bearer ${apiKey}`,
    //   },
    // });

    // Step 3: 使用 API Key 创建对话
    const conversationUrl = "http://10.129.227.177:7861/v1/conversation/set";
    const conversationResponse = await fetch(conversationUrl, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
      },
      body:JSON.stringify({
        dialog_id:dialogId,
      }),
    });

    if (!conversationResponse.ok) {
      throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "创建对话失败" });
    }

    const conversationData = (await conversationResponse.json()) as RemoteConversationResponse;
    const conversationId = conversationData.data?.id;

    if (!conversationId) {
      throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "远程服务返回的对话 ID 异常" });
    }

    // Step 4: 保存会话到数据库
    const newConversation = new ConversationList({
      knowledgeBaseId: input.knowledgeBaseId,
      conversationName: input.conversationName,
      userId: foundUser.id,
      createTime: new Date(),
      remoteConversationId: conversationId, // 保存对话 ID
      apiKey: apiKey, // 保存 API Key
    });

    await em.persistAndFlush(newConversation);

    // 返回结果
    return {
      status: "success",
      message: "会话创建成功",
      conversationId: conversationId,
      token: apiKey,
    };
  });
