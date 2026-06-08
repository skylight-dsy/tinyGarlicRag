import { EntityManager } from "@mikro-orm/core";
import { TRPCError } from "@trpc/server";
import { KnowledgeBase, PublishStatus } from "src/server/db/entities/knowledgeBase";
import { AuditStatus, KnowledgeBaseAudit } from "src/server/db/entities/KnowledgeBaseAudit";
import { KnowledgeBaseLLM } from "src/server/db/entities/knowledgeBaseLLM";
import { Role } from "src/server/db/entities/user";
import { libraryAdminAuthProcedure } from "src/server/trpc/procedure/base";
import { parseSnapshot } from "src/server/utils/auditFields";
import { forkEntityManager } from "src/utils/getOrm";
import { z } from "zod";

// 定义获取 LLM 设置的输入模式
export const GetLLMSettingsSchema = z.object({
  knowledgeBaseId: z.number().min(1, "智能体ID不能为空"),
});

// 定义 LLM 设置的输出模式
export const LLMSettingsSchema = z.object({
  avatar: z.string(),
  name: z.string(),
  description: z.string(),
  id: z.number(),
  llmId: z.string(),
  llmSetting: z.object({
    temperature: z.number(),
    top_p: z.number(),
    presence_penalty: z.number(),
    frequency_penalty: z.number(),
    max_tokens: z.number(),
  }),
  quote: z.boolean(),
  selfRag: z.boolean(),
  systemPrompt: z.string(),
  prologue: z.string(),
  emptyResponse: z.string(),
  parameters: z.array(
    z.object({
      key: z.string(),
      optional: z.boolean(),
    }),
  ),
  topN: z.number(),
  topK: z.number(),
  similarityThreshold: z.number(),
  vectorSimilarityWeight: z.number(),
  knowledgeBaseId: z.number(),
  createTime: z.date(),
  updateTime: z.date(),
  useRaptor: z.boolean(),
  prompt: z.string(),
  maxToken: z.number(),
  threshold: z.number(),
  maxCluster: z.number(),
  randomSeed: z.number(),
  embedModel: z.string(),
  parserId: z.string(),
  permission: z.string(),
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
  .query(async ({ input, ctx: { user } }) => {
    const em: EntityManager = await forkEntityManager();

    // 查询对应智能体的 LLM 设置
    const llmSettings = await em.findOne(KnowledgeBaseLLM, { knowledgeBase: { id: input.knowledgeBaseId } });
    if (!llmSettings) {
      throw new TRPCError({
        code: "NOT_FOUND",
        message: "未找到指定智能体的 LLM 设置。",
      });
    }

    // 在KnowledgeBase实习中查找对应的知识库
    const knowledgeBase = await em.findOne(KnowledgeBase, { id: input.knowledgeBaseId });
    if (!knowledgeBase) {
      throw new TRPCError({
        code: "NOT_FOUND",
        message: "未找到指定的知识库。",
      });
    }

    // 确保 `createTime` 和 `updateTime` 存在，如果不存在则抛出错误或初始化为当前时间
    if (!llmSettings.createTime || !llmSettings.updateTime) {
      throw new TRPCError({
        code: "INTERNAL_SERVER_ERROR",
        message: "LLM 设置的时间戳数据缺失。",
      });
    }

    // 已发布 + 作者/管理员 视图：若存在 pending 审核，则用其 afterSnapshot 覆盖审核字段，
    // 让编辑表单展示「作者最近一次提交」的草稿，而不是已发布的旧值。
    // 否则在保存后回到表单只能看到旧值（审核字段被延后到通过时才落库）。
    const isAuthor = knowledgeBase.userId === user.id;
    const isAdmin = user.role === Role.ADMIN;
    let pendingSnap: ReturnType<typeof parseSnapshot> = null;
    if ((isAuthor || isAdmin) && knowledgeBase.publishStatus === PublishStatus.PUBLISHED) {
      const pending = await em.findOne(
        KnowledgeBaseAudit,
        { knowledgeBaseId: knowledgeBase.id, status: AuditStatus.PENDING },
        { orderBy: { createTime: "DESC" } },
      );
      if (pending) {
        pendingSnap = parseSnapshot(pending.editedAfterSnapshot ?? pending.afterSnapshot);
      }
    }

    const overlayedName = pendingSnap?.name ?? knowledgeBase.name;
    const overlayedDescription = pendingSnap?.description ?? knowledgeBase.description ?? "";
    const overlayedAvatar = pendingSnap?.coverImage ?? knowledgeBase.coverImage ?? "";
    const overlayedPermission = pendingSnap?.permission ?? llmSettings.permission ?? "";
    const overlayedSystemPrompt = pendingSnap?.systemPrompt ?? llmSettings.systemPrompt ?? "";
    const overlayedPrologue = pendingSnap?.prologue ?? llmSettings.prologue ?? "";
    const overlayedEmptyResponse = pendingSnap?.emptyResponse ?? llmSettings.emptyResponse ?? "";

    // 保证所有字段都有默认值
    return {
      avatar: overlayedAvatar,
      name: overlayedName,
      description: overlayedDescription,
      id: llmSettings.id,
      llmId: llmSettings.llmId ?? "",
      llmSetting: {
        temperature: llmSettings.llmSetting?.temperature ?? 0,
        top_p: llmSettings.llmSetting?.top_p ?? 0,
        presence_penalty: llmSettings.llmSetting?.presence_penalty ?? 0,
        frequency_penalty: llmSettings.llmSetting?.frequency_penalty ?? 0,
        max_tokens: llmSettings.llmSetting?.max_tokens ?? 0,
      },

      quote: llmSettings.quote ?? false,
      selfRag: llmSettings.selfRag ?? true,
      systemPrompt: overlayedSystemPrompt,
      prologue: overlayedPrologue,
      emptyResponse: overlayedEmptyResponse,
      parameters: llmSettings.parameters ?? [],
      topN: llmSettings.topN ?? 0,
      topK: llmSettings.topK ?? 0,
      similarityThreshold: llmSettings.similarityThreshold ?? 0,
      vectorSimilarityWeight: llmSettings.vectorSimilarityWeight ?? 0,
      knowledgeBaseId: input.knowledgeBaseId,
      createTime: llmSettings.createTime,
      updateTime: llmSettings.updateTime,
      useRaptor: llmSettings.useRaptor ?? false,
      prompt: llmSettings.prompt ?? "",
      maxToken: llmSettings.maxToken ?? 0,
      threshold: llmSettings.threshold ?? 0,
      maxCluster: llmSettings.maxCluster ?? 0,
      randomSeed: llmSettings.randomSeed ?? 0,
      embedModel: llmSettings.embedModel ?? "",
      parserId: llmSettings.parserId ?? "",
      permission: overlayedPermission,
    };
  });
