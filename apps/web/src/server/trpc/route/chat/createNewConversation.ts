import { EntityManager } from "@mikro-orm/core";
import { TRPCError } from "@trpc/server";
import fetch from "node-fetch";
import { ConversationList } from "src/server/db/entities/conversationList";
import { KnowledgeBase } from "src/server/db/entities/knowledgeBase";
import { KnowledgeBaseLLM } from "src/server/db/entities/knowledgeBaseLLM";
import { User } from "src/server/db/entities/user";
import { authProcedure } from "src/server/trpc/procedure/base";
import { forkEntityManager } from "src/utils/getOrm";
import { z } from "zod";

// 接受字段
export const CreateConversationSchema = z.object({
  knowledgeBaseId: z.number().min(1, "智能体ID不能为空"),
  conversationName: z.string().min(1, "会话名称不能为空"),
  top_n: z.number().default(6),
  top_k: z.number().default(1024),
  similarity_threshold: z.number().default(0.1),
  vector_similarity_weight: z.number().default(0.3),
  prompt_config: z.object({
    quote: z.boolean(),
    self_rag: z.boolean(),
    system: z.string(),
    prologue: z.string(),
    parameters: z.array(z.object({
      key: z.string(),
      optional: z.boolean(),
    })),
    empty_response: z.string(),
  }).optional(),
  llm_id: z.string().default("Qwen2.5-72B-Instruct"), // 默认模型
  llm_setting: z.object({
    temperature: z.number().default(0.1),
    top_p: z.number().default(0.3),
    presence_penalty: z.number().default(0.4),
    frequency_penalty: z.number().default(0.7),
    max_tokens: z.number().default(15000),
  }).optional(),
});

// 定义响应模式
export const CreateConversationResponseSchema = z.object({
  status: z.string(),
  message: z.string(),
  conversationId: z.string(),
  token: z.string(),
  dialogID:z.string(),
  llmId: z.string(),
  isDirectModelConversation: z.boolean(),
  createTime:z.date(),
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
      throw new TRPCError({ code: "NOT_FOUND", message: "智能体未找到" });
    }

    const knowledgeBaseLLM = await em.findOne(KnowledgeBaseLLM, { knowledgeBase: knowledgeBase });

    // 获取 LLM 配置，如果没有配置，则使用默认值
    const llmSetting = knowledgeBaseLLM
      ? knowledgeBaseLLM.llmSetting
      : {
        temperature: 0.1,
        top_p: 0.3,
        presence_penalty: 0.4,
        frequency_penalty: 0.7,
        max_tokens: 15000,
      };

    const kbId = knowledgeBase.knowledgeBaseId;

    // Step 1: 调用远程服务获取 dialog_id
    // 更新后的后端代码
    const dialogUrl = process.env.REMOTE_URL + "/v1/dialog/set";
    const dialogPayload = {
      name: input.conversationName,
      kb_ids: [kbId], // 使用智能体 ID
      top_n: knowledgeBaseLLM?.topN ?? input.top_n,
      top_k: knowledgeBaseLLM?.topK ?? input.top_k,
      similarity_threshold: knowledgeBaseLLM?.similarityThreshold ?? input.similarity_threshold,
      vector_similarity_weight: knowledgeBaseLLM?.vectorSimilarityWeight ?? input.vector_similarity_weight,
      prompt_config: {
        quote: knowledgeBaseLLM?.quote ?? true, // 是否返回引用
        self_rag: knowledgeBaseLLM?.selfRag ?? false, // 是否使用 Self-RAG
        system: knowledgeBaseLLM?.systemPrompt || "{knowledge}", // 系统提示
        prologue: knowledgeBaseLLM?.prologue || "", // 对话开始提示
        parameters: knowledgeBaseLLM?.parameters || [{ key: "knowledge", optional: false }],
        empty_response: knowledgeBaseLLM?.emptyResponse || "", // 智能体未找到时的回复
      },
      llm_id: input.llm_id || process.env.NEXT_PUBLIC_LLM_V3, // 默认 LLM 模型为
      llm_setting: llmSetting,
      rerank_id: "BAAI/bge-reranker-v2-m3", // 固定的 rerank_id
    };

    // 发送请求
    const dialogResponse = await fetch(dialogUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(dialogPayload),
    });

    if (!dialogResponse.ok) {
      throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "获取或更新 Dialog 设置失败" });
    }

    const dialogData = (await dialogResponse.json()) as RemoteDialogResponse;

    const dialogId = dialogData.data?.id;

    if (!dialogId) {
      throw new TRPCError({ code: "INTERNAL_SERVER_ERROR",
        message: "远程DialogID获取失败, data: " + JSON.stringify(dialogData.data) });
    }


    // Step 2: 使用 dialog_id 获取 API-KEY
    const tokenUrl = process.env.REMOTE_URL + "/v1/api/new_token";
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
    const conversationUrl = process.env.REMOTE_URL + "/v1/api/new_conversation";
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
      dialogID:dialogId,
      isDirectModelConversation: false,
      llmId:input.llm_id,
    });

    await em.persistAndFlush(newConversation);

    // 返回结果
    return {
      status: "success",
      message: "会话创建成功",
      conversationId: conversationId,
      dialogID:dialogId,
      token: apiKey,
      isDirectModelConversation: false,
      llmId: newConversation.llmId || "Qwen2.5-72B-Instruct",
      createTime:newConversation.createTime ?? new Date(),
    };
  });
