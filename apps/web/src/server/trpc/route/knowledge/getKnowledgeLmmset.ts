import { EntityManager } from "@mikro-orm/core";
import { TRPCError } from "@trpc/server";
import { KnowledgeBaseLLM } from "src/server/db/entities/knowledgeBaseLLM";
import { libraryAdminAuthProcedure } from "src/server/trpc/procedure/base";
import { forkEntityManager } from "src/utils/getOrm";
import { z } from "zod";

// 定义获取 LLM 设置的输入模式
export const GetLLMSettingsSchema = z.object({
  knowledgeBaseId: z.number().min(1, "智能体ID不能为空"),
});

// 定义 LLM 设置的输出模式
export const LLMSettingsSchema = z.object({
  id: z.number(),
  llmId: z.string(),
  llmSetting: z.object({
    temperature: z.number(),
    top_p: z.number(),
    presence_penalty: z.number(),
    frequency_penalty: z.number(),
    max_tokens: z.number(),
  }),
  quote: z.boolean().optional(),
  selfRag: z.boolean().optional(),
  systemPrompt: z.string().optional(),
  prologue: z.string().optional(),
  emptyResponse: z.string().optional(),
  parameters: z.array(
    z.object({
      key: z.string(),
      optional: z.boolean(),
    }),
  ).optional(),
  topN: z.number().optional(),
  topK: z.number().optional(),
  similarityThreshold: z.number().optional(),
  vectorSimilarityWeight: z.number().optional(),
  knowledgeBaseId: z.number(),
  createTime: z.date(),
  updateTime: z.date(),
  useRaptor: z.boolean().optional(),
  prompt: z.string().optional(),
  maxToken: z.number().optional(),
  threshold: z.number().optional(),
  maxCluster: z.number().optional(),
  randomSeed: z.number().optional(),
  embedModel: z.string().optional(),
  parserId: z.string().optional(),
  permission:z.string().optional(),
});

// 定义 TRPC 端点
export const getLLMSettings = libraryAdminAuthProcedure
  .meta({
    openapi: {
      method: "GET",
      path: "/knowledge-base-llm/get-settings",
      tags: ["knowledge-base-llm"],
      summary: "获取智能体LLM设置",
    },
  })
  .input(GetLLMSettingsSchema)
  .output(LLMSettingsSchema)
  .query(async ({ input }) => {
    const em: EntityManager = await forkEntityManager();

    // 查询对应智能体的 LLM 设置
    const llmSettings = await em.findOne(KnowledgeBaseLLM, { knowledgeBase: { id: input.knowledgeBaseId } });
    if (!llmSettings) {
      throw new TRPCError({
        code: "NOT_FOUND",
        message: "未找到指定智能体的 LLM 设置。",
      });
    }

    // 确保 `createTime` 和 `updateTime` 存在，如果不存在则抛出错误或初始化为当前时间
    if (!llmSettings.createTime || !llmSettings.updateTime) {
      throw new TRPCError({
        code: "INTERNAL_SERVER_ERROR",
        message: "LLM 设置的时间戳数据缺失。",
      });
    }

    return {
      id: llmSettings.id,
      llmId: llmSettings.llmId,
      llmSetting: llmSettings.llmSetting,
      quote: llmSettings.quote,
      selfRag: llmSettings.selfRag,
      systemPrompt: llmSettings.systemPrompt,
      prologue: llmSettings.prologue,
      emptyResponse: llmSettings.emptyResponse,
      parameters: llmSettings.parameters,
      topN: llmSettings.topN,
      topK: llmSettings.topK,
      similarityThreshold: llmSettings.similarityThreshold,
      vectorSimilarityWeight: llmSettings.vectorSimilarityWeight,
      knowledgeBaseId: input.knowledgeBaseId,
      createTime: llmSettings.createTime, // 保证是 `Date` 类型
      updateTime: llmSettings.updateTime, // 保证是 `Date` 类型
      useRaptor: llmSettings.useRaptor,
      prompt: llmSettings.prompt,
      maxToken: llmSettings.maxToken,
      threshold: llmSettings.threshold,
      maxCluster: llmSettings.maxCluster,
      randomSeed: llmSettings.randomSeed,
      embedModel: llmSettings.embedModel,
      parserId: llmSettings.parserId,
      permission: llmSettings.permission,
    };
  });
