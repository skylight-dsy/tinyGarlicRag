import { EntityManager } from "@mikro-orm/core";
import { TRPCError } from "@trpc/server";
import fetch from "node-fetch";
import { ConversationList } from "src/server/db/entities/conversationList";
import { KnowledgeBase } from "src/server/db/entities/knowledgeBase";
import { KnowledgeBaseLLM } from "src/server/db/entities/knowledgeBaseLLM";
import { libraryAdminAuthProcedure } from "src/server/trpc/procedure/base";
import { forkEntityManager } from "src/utils/getOrm";
import { z } from "zod";

// 输入参数
export const ChangeConversationModelSchema = z.object({
  conversationId: z.string().min(1, "conversationId不能为空"), // 对应 dialogID
  modelName: z.string().min(1, "modelName不能为空"),
});

export type ChangeConversationModel = z.infer<typeof ChangeConversationModelSchema>;

// 响应
export const ChangeConversationModelResponseSchema = z.object({
  status: z.string(),
  message: z.string(),
});

// 主函数
export const changeConversationModel = libraryAdminAuthProcedure
  .meta({
    openapi: {
      method: "POST",
      path: "/conversation/change-model",
      tags: ["conversation"],
      summary: "更改对话的大模型",
    },
  })
  .input(ChangeConversationModelSchema)
  .output(ChangeConversationModelResponseSchema)
  .mutation(async ({ input }) => {
    const em: EntityManager = await forkEntityManager();

    // 1. 查找 ConversationList
    const conversation = await em.findOne(ConversationList, { remoteConversationId: input.conversationId });
    if (!conversation) {
      throw new TRPCError({ code: "NOT_FOUND", message: "对话未找到" });
    }

    // 2. 如果是直接与大模型对话，直接修改 llmId 字段
    if (conversation.isDirectModelConversation) {
      conversation.llmId = input.modelName;
      await em.persistAndFlush(conversation);
      return {
        status: "success",
        message: "直接对话模型已变更",
      };
    }

    // 3. 否则，查找 knowledgeBase 和 LLM 配置，准备远程调用
    if (!conversation.knowledgeBaseId) {
      throw new TRPCError({ code: "BAD_REQUEST", message: "知识库对话未关联智能体ID" });
    }
    const knowledgeBase = await em.findOne(KnowledgeBase, { id: conversation.knowledgeBaseId });
    if (!knowledgeBase) {
      throw new TRPCError({ code: "NOT_FOUND", message: "智能体未找到" });
    }

    const knowledgeBaseLLM = await em.findOne(KnowledgeBaseLLM, { knowledgeBase: knowledgeBase });
    // 用默认值兜底
    const llmSetting = (knowledgeBaseLLM && knowledgeBaseLLM.llmSetting) || {
      temperature: 0.1,
      top_p: 0.3,
      presence_penalty: 0.4,
      frequency_penalty: 0.7,
      max_tokens: 8000,
    };

    // 4. 组装 payload 并远程调用
    const updatePayload = {
      dialog_id: conversation.dialogID,
      llm_id: input.modelName,
      kb_ids: [knowledgeBase.knowledgeBaseId],
      name: conversation.conversationName,
      llm_setting: llmSetting,
      top_n: knowledgeBaseLLM?.topN ?? 6,
      top_k: knowledgeBaseLLM?.topK ?? 1024,
      similarity_threshold: knowledgeBaseLLM?.similarityThreshold ?? 0.1,
      vector_similarity_weight: knowledgeBaseLLM?.vectorSimilarityWeight ?? 0.3,
      prompt_config: {
        system: knowledgeBaseLLM?.systemPrompt ?? "{knowledge}",
        empty_response: knowledgeBaseLLM?.emptyResponse ?? "Sorry! 智能体中未找到相关内容！",
        prologue: knowledgeBaseLLM?.prologue ?? "您好，我是小蒜，请问有什么可以帮你的吗。",
        self_rag: knowledgeBaseLLM?.selfRag ?? false,
        parameters: knowledgeBaseLLM?.parameters ?? [{ key: "knowledge", optional: false }],
        quote: knowledgeBaseLLM?.quote ?? true,
      },
      rerank_id: "BAAI/bge-reranker-v2-m3", // 固定
    };

    try {
      const resp = await fetch(process.env.REMOTE_URL + "/v1/dialog/set", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updatePayload),
      });
      if (!resp.ok) {
        throw new Error("远程服务调用失败");
      }
    } catch (e: any) {
      throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: e.message });
    }

    // 5. 同步 ConversationList 的 llmId 字段
    conversation.llmId = input.modelName;
    await em.persistAndFlush(conversation);

    return {
      status: "success",
      message: "知识库对话模型已变更",
    };
  });
