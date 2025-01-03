import { EntityManager } from "@mikro-orm/core";
import { TRPCError } from "@trpc/server";
import { ConversationList } from "src/server/db/entities/conversationList";
import { KnowledgeBase } from "src/server/db/entities/knowledgeBase"; // 引入 KnowledgeBase 实体
import { KnowledgeBaseLLM } from "src/server/db/entities/knowledgeBaseLLM"; // 引入 KnowledgeBaseLLM 实体
import { User } from "src/server/db/entities/user";
import { authProcedure } from "src/server/trpc/procedure/base";
import { forkEntityManager } from "src/utils/get-orm";
import { REMOTE_URL } from "src/utils/processEnv";
import { z } from "zod";

// 定义输入模式
export const CreateOrUpdateLLMSchema = z.object({
  knowledgeBaseId: z.number().min(1, "知识库ID不能为空"), // 必填，知识库ID
  llmId: z.string().min(1, "LLM模型名称不能为空"), // 必填，LLM模型名称
  llmSetting: z.object({
    temperature: z.number().min(0).max(1).optional(), // 可选配置项
    top_p: z.number().min(0).max(1).optional(),
    presence_penalty: z.number().min(0).max(2).optional(),
    frequency_penalty: z.number().min(0).max(2).optional(),
    max_tokens: z.number().min(1).optional(),
  }).optional(),
  // 提示设置相关字段
  quote: z.boolean().optional(),
  selfRag: z.boolean().optional(),
  systemPrompt: z.string().optional(),
  prologue: z.string().optional(),
  emptyResponse: z.string().optional(),
  parameters: z.array(z.object({ key: z.string(), optional: z.boolean() })).optional(),
  // 搜索设置相关字段
  topN: z.number().optional(),
  topK: z.number().optional(),
  similarityThreshold: z.number().optional(),
  vectorSimilarityWeight: z.number().optional(),
});

// 定义响应模式
export const CreateOrUpdateLLMResponseSchema = z.object({
  status: z.string(),
  message: z.string(),
  knowledgeBaseLLMId: z.number(), // 返回创建或更新的 KnowledgeBaseLLM ID
});

export const createOrUpdateLLM = authProcedure
  .meta({
    openapi: {
      method: "POST",
      path: "/knowledge-base-llm/create-or-update",
      tags: ["knowledge-base-llm"],
      summary: "创建或更新知识库LLM设置",
    },
  })
  .input(CreateOrUpdateLLMSchema)
  .output(CreateOrUpdateLLMResponseSchema)
  .mutation(async ({ input, ctx: { user } }) => {
    const em: EntityManager = await forkEntityManager();

    // 验证用户是否存在
    const foundUser = await em.findOne(User, { id: user?.id });
    if (!foundUser) {
      throw new TRPCError({ code: "NOT_FOUND", message: "用户未找到" });
    }

    // 获取对应的知识库
    const knowledgeBase = await em.findOne(KnowledgeBase, { id: input.knowledgeBaseId });
    if (!knowledgeBase) {
      throw new TRPCError({ code: "NOT_FOUND", message: "知识库未找到" });
    }

    // 查找与此知识库关联的所有对话
    const conversations = await em.find(ConversationList, {
      knowledgeBaseId: knowledgeBase.id,
    });

    // 检查是否已经有对应的 KnowledgeBaseLLM
    let knowledgeBaseLLM = await em.findOne(KnowledgeBaseLLM, { knowledgeBase: knowledgeBase });

    // 如果已存在，更新 LLM 设置；否则，创建新的 LLM 配置
    if (knowledgeBaseLLM) {
      // 更新现有的 LLM 配置
      knowledgeBaseLLM.llmId = input.llmId; // 更新 LLM 名称
      if (input.llmSetting) {
        knowledgeBaseLLM.llmSetting = { ...knowledgeBaseLLM.llmSetting, ...input.llmSetting }; // 合并更新设置
      }

      // 提示设置相关字段
      knowledgeBaseLLM.quote = input.quote;
      knowledgeBaseLLM.selfRag = input.selfRag;
      knowledgeBaseLLM.systemPrompt = input.systemPrompt;
      knowledgeBaseLLM.prologue = input.prologue;
      knowledgeBaseLLM.emptyResponse = input.emptyResponse;
      knowledgeBaseLLM.parameters = input.parameters;

      // 搜索设置相关字段
      knowledgeBaseLLM.topN = input.topN;
      knowledgeBaseLLM.topK = input.topK;
      knowledgeBaseLLM.similarityThreshold = input.similarityThreshold;
      knowledgeBaseLLM.vectorSimilarityWeight = input.vectorSimilarityWeight;

      knowledgeBaseLLM.updateTime = new Date(); // 更新修改时间
      await em.persistAndFlush(knowledgeBaseLLM); // 保存更新
    } else {
      // 如果不存在，则创建新的 KnowledgeBaseLLM
      knowledgeBaseLLM = new KnowledgeBaseLLM({
        llmId: input.llmId, // 设置新的 LLM 名称
        llmSetting: input.llmSetting || {
          temperature: 0.1,
          top_p: 0.3,
          presence_penalty: 0.4,
          frequency_penalty: 0.7,
          max_tokens: 15000,
        },
        knowledgeBase: knowledgeBase,
        // 提示设置相关字段
        quote: input.quote,
        selfRag: input.selfRag,
        systemPrompt: input.systemPrompt,
        prologue: input.prologue,
        emptyResponse: input.emptyResponse,
        parameters: input.parameters,
        // 搜索设置相关字段
        topN: input.topN,
        topK: input.topK,
        similarityThreshold: input.similarityThreshold,
        vectorSimilarityWeight: input.vectorSimilarityWeight,
      });

      await em.persistAndFlush(knowledgeBaseLLM); // 保存新的 LLM 配置
    }

    // 更新与知识库关联的所有对话
    for (const conversation of conversations) {
      // 构建更新请求负载
      const updatePayload = {
        dialog_id: conversation.dialogID,
        llm_id: knowledgeBaseLLM.llmId,
        kb_ids: [knowledgeBase.knowledgeBaseId],
        name:conversation.conversationName,
        llm_setting: knowledgeBaseLLM.llmSetting,
        top_n:input.topN,
        top_k:input.topK,
        similarity_threshold:input.similarityThreshold,
        vector_similarity_weight:input.vectorSimilarityWeight,
        prompt_config:{
          system:input.systemPrompt,
          empty_response:input.emptyResponse,
          prologue:input.prologue,
          self_rag:input.selfRag,
          parameters:[{ key: "knowledge", optional: false }],
          quote:input.quote,
        },
        rerank_id: "BAAI/bge-reranker-v2-m3",
      };

      try {
        const data = await fetch(REMOTE_URL + "/v1/dialog/set", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(updatePayload),
        });

        console.log(data);

      } catch (error: any) {
        return {
          status: "error",
          message:error.message,
          knowledgeBaseLLMId: knowledgeBaseLLM.id,
        };
      }
    }

    return {
      status: "success",
      message: knowledgeBaseLLM ? "LLM配置更新成功" : "LLM配置创建成功",
      knowledgeBaseLLMId: knowledgeBaseLLM.id,
    };
  });
