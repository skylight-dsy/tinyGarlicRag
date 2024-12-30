import { EntityManager } from "@mikro-orm/core";
import { TRPCError } from "@trpc/server";
import fetch from "node-fetch";
import { KnowledgeBase } from "src/server/db/entities/knowledgeBase";
import { KnowledgeBaseLLM } from "src/server/db/entities/knowledgeBaseLLM";
import { User } from "src/server/db/entities/user";
import { authProcedure } from "src/server/trpc/procedure/base";
import { forkEntityManager } from "src/utils/get-orm";
import { REMOTE_URL } from "src/utils/processEnv";
import { z } from "zod";

// 接受字段
export const ChangeDialogSetSchema = z.object({
  dialogId:z.string().min(1, "dialogId不能为空"),
  knowledgeBaseId: z.number().min(1, "知识库ID不能为空"),
  conversationName: z.string(),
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
});


// 定义响应模式
export const ChangeDialogSetResponseSchema = z.object({
  status: z.string(),
  message: z.string(),
});

export const changeDialogSet = authProcedure
  .meta({
    openapi: {
      method: "POST",
      path: "/conversation/create",
      tags: ["conversation"],
      summary: "创建新的会话",
    },
  })
  .input(ChangeDialogSetSchema)
  .output(ChangeDialogSetResponseSchema)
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

    // Step 1: 查找与知识库关联的 LLM 配置
    const knowledgeBaseLLM = await em.findOne(KnowledgeBaseLLM, { knowledgeBase: knowledgeBase });
    let llmConfig = {
      llmId: "Qwen2.5-72B-Instruct", // 默认 LLM 模型
      llmSetting: {
        temperature: 0.1,
        top_p: 0.3,
        presence_penalty: 0.4,
        frequency_penalty: 0.7,
        max_tokens: 15000, // 默认最大 token 为 15000
      },
    };

    if (knowledgeBaseLLM) {
      // 如果找到对应的 LLM 配置，从数据库中获取配置
      llmConfig = {
        llmId: knowledgeBaseLLM.llmId || "Qwen2.5-72B-Instruct",
        llmSetting: {
          temperature: knowledgeBaseLLM.llmSetting?.temperature || 0.1,
          top_p: knowledgeBaseLLM.llmSetting?.top_p || 0.3,
          presence_penalty: knowledgeBaseLLM.llmSetting?.presence_penalty || 0.4,
          frequency_penalty: knowledgeBaseLLM.llmSetting?.frequency_penalty || 0.7,
          max_tokens: knowledgeBaseLLM.llmSetting?.max_tokens || 15000,
        },
      };
    }

    console.log("====");
    console.log(llmConfig.llmId);

    // Step 2: 使用传入的参数覆盖数据库中的 LLM 配置（如果有的话）
    const dialogPayload = {
      dialogId: input.dialogId,
      name: input.conversationName,
      kb_ids: [kbId], // 使用知识库 ID
      top_n: input.top_n,
      top_k: input.top_k,
      similarity_threshold: input.similarity_threshold,
      vector_similarity_weight: input.vector_similarity_weight,
      prompt_config: {
        quote: input.prompt_config?.quote ?? true, // 是否返回引用
        self_rag: input.prompt_config?.self_rag ?? false, // 是否使用 Self-RAG
        system: input.prompt_config?.system || "{knowledge}", // 系统提示
        prologue: input.prompt_config?.prologue || "您好，我是未名小蒜，请问有什么可以帮你的吗。", // 对话开始提示
        parameters: input.prompt_config?.parameters || [{ key: "knowledge", optional: false }],
        empty_response: input.prompt_config?.empty_response || "Sorry! 知识库中未找到相关内容！", // 知识库未找到时的回复
      },
      llm_id:  llmConfig.llmId, // 使用数据库中的 LLM 名称或传入的名称
      llm_setting: {
        temperature:  llmConfig.llmSetting.temperature,
        top_p: llmConfig.llmSetting.top_p,
        presence_penalty:  llmConfig.llmSetting.presence_penalty,
        frequency_penalty: llmConfig.llmSetting.frequency_penalty,
        max_tokens:  llmConfig.llmSetting.max_tokens,
      },
      rerank_id: "BAAI/bge-reranker-v2-m3", // 固定的 rerank_id
    };

    // Step 3: 调用远程服务获取 dialog_id
    const dialogUrl = REMOTE_URL + "/v1/dialog/set";
    const dialogResponse = await fetch(dialogUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(dialogPayload),
    });

    console.log(dialogResponse);

    if (!dialogResponse.ok) {
      throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "获取或更新 Dialog 设置失败" });
    }

    // 返回结果
    return {
      status: "success",
      message: "对话参数改变成功",
    };
  });
