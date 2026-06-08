import { EntityManager } from "@mikro-orm/core";
import { TRPCError } from "@trpc/server";
import { ConversationList } from "src/server/db/entities/conversationList";
import { KnowledgeBase, PublishStatus } from "src/server/db/entities/knowledgeBase"; // 引入 KnowledgeBase 实体
import { AuditStatus, AuditTriggerReason, KnowledgeBaseAudit } from "src/server/db/entities/KnowledgeBaseAudit";
import { KnowledgeBaseLLM } from "src/server/db/entities/knowledgeBaseLLM"; // 引入 KnowledgeBaseLLM 实体
import { Role, User } from "src/server/db/entities/user";
import { libraryAdminAuthProcedure } from "src/server/trpc/procedure/base";
import {
  buildSnapshot,
  diffSnapshots,
  parseSnapshot,
  serializeSnapshot,
} from "src/server/utils/auditFields";
import { fetchKbDocuments } from "src/server/utils/fetchKbDocuments";
import { forkEntityManager } from "src/utils/getOrm";
import { z } from "zod";

// 定义输入模式
export const CreateOrUpdateLLMSchema = z.object({
  knowledgeBaseId: z.number().min(1, "智能体ID不能为空"), // 必填，智能体ID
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

export const createOrUpdateLLM = libraryAdminAuthProcedure
  .meta({
    openapi: {
      method: "POST",
      path: "/knowledge-base-llm/create-or-update",
      tags: ["knowledge-base-llm"],
      summary: "创建或更新智能体LLM设置",
    },
  })
  .input(CreateOrUpdateLLMSchema)
  .output(CreateOrUpdateLLMResponseSchema)
  .mutation(async ({ input, ctx: { user } }) => {
    const em: EntityManager = await forkEntityManager();

    // 获取对应的智能体
    const knowledgeBase = await em.findOne(KnowledgeBase, { id: input.knowledgeBaseId });
    if (!knowledgeBase) {
      throw new TRPCError({ code: "NOT_FOUND", message: "智能体未找到" });
    }

    // spec 5.12：已封禁智能体不允许任何编辑
    if (knowledgeBase.publishStatus === PublishStatus.BANNED) {
      throw new TRPCError({ code: "FORBIDDEN", message: "该智能体已被永久封禁，无法编辑" });
    }

    // 鉴别当前操作者：作者 vs 系统管理员代提
    const foundUser = user?.id ? await em.findOne(User, { id: user.id }) : null;
    const isAdmin = foundUser?.role === Role.ADMIN;
    const isAuthor = !!foundUser && knowledgeBase.userId === foundUser.id;
    // 已发布 + 作者编辑（非系统管理员代提）→ LLM 审核字段（systemPrompt/prologue/emptyResponse）延后
    const isPublishedBefore = knowledgeBase.publishStatus === PublishStatus.PUBLISHED;
    const isAdminDirectEdit = isAdmin && !isAuthor;
    const shouldDeferAuditFields = isPublishedBefore && !isAdminDirectEdit;

    // spec 3.3：作者在 PENDING 状态下不能再改审核字段（必须先撤回）
    if (isAuthor && !isAdmin) {
      const pendingAudit = await em.findOne(KnowledgeBaseAudit, {
        knowledgeBaseId: knowledgeBase.id,
        status: AuditStatus.PENDING,
      });
      if (pendingAudit) {
        const existingLLM = await em.findOne(KnowledgeBaseLLM, { knowledgeBase });
        const auditFieldChanged =
          (existingLLM?.systemPrompt ?? "") !== (input.systemPrompt ?? "")
          || (existingLLM?.prologue ?? "") !== (input.prologue ?? "")
          || (existingLLM?.emptyResponse ?? "") !== (input.emptyResponse ?? "");
        if (auditFieldChanged) {
          throw new TRPCError({
            code: "BAD_REQUEST",
            message: "该智能体有正在进行的审核，请先撤回审核后再修改审核字段",
          });
        }
      }
    }

    // 查找与此智能体关联的所有对话
    const conversations = await em.find(ConversationList, {
      knowledgeBaseId: knowledgeBase.id,
    });

    // 检查是否已经有对应的 KnowledgeBaseLLM
    let knowledgeBaseLLM = await em.findOne(KnowledgeBaseLLM, { knowledgeBase: knowledgeBase });

    // 在修改前捕获 before 快照（用于审核 diff）
    // 数据集未在本接口变更：仅在已发布时拉取一次当前文档清单，before/after 共用
    const currentDocs = isPublishedBefore
      ? await fetchKbDocuments(knowledgeBase.knowledgeBaseId)
      : null;
    const persistedBefore = parseSnapshot(knowledgeBase.publishedSnapshot);
    const beforeDocs = persistedBefore?.documents ?? currentDocs ?? undefined;
    const auditBefore = persistedBefore
      ? { ...persistedBefore, documents: beforeDocs }
      : buildSnapshot(knowledgeBase, knowledgeBaseLLM ?? undefined, currentDocs ?? undefined);

    // 如果已存在，更新 LLM 设置；否则，创建新的 LLM 配置
    // 「审核字段」（systemPrompt/prologue/emptyResponse）在已发布 + 作者编辑场景下不直接落库，
    // 仅在 afterSnapshot 中记录，待 approveAudit 时由 审核流程统一回写。
    if (knowledgeBaseLLM) {
      if (input.llmSetting) {
        knowledgeBaseLLM.llmSetting = { ...knowledgeBaseLLM.llmSetting, ...input.llmSetting }; // 合并更新设置
      }

      // 非审核字段总是即时生效
      knowledgeBaseLLM.quote = input.quote;
      knowledgeBaseLLM.selfRag = input.selfRag;
      knowledgeBaseLLM.parameters = input.parameters;

      // 审核字段：仅在草稿态或系统管理员代提时直接落库
      if (!shouldDeferAuditFields) {
        knowledgeBaseLLM.systemPrompt = input.systemPrompt;
        knowledgeBaseLLM.prologue = input.prologue;
        knowledgeBaseLLM.emptyResponse = input.emptyResponse;
      }

      // 搜索设置相关字段（非审核字段）
      knowledgeBaseLLM.topN = input.topN;
      knowledgeBaseLLM.topK = input.topK;
      knowledgeBaseLLM.similarityThreshold = input.similarityThreshold;
      knowledgeBaseLLM.vectorSimilarityWeight = input.vectorSimilarityWeight;

      knowledgeBaseLLM.updateTime = new Date(); // 更新修改时间
      await em.persistAndFlush(knowledgeBaseLLM); // 保存更新
    } else {
      // 如果不存在，则创建新的 KnowledgeBaseLLM（首次创建 = 草稿态，不存在 defer）
      knowledgeBaseLLM = new KnowledgeBaseLLM({
        llmId: "", // llmId 由后端或环境变量决定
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

    // 更新与智能体关联的所有对话
    // 审核字段（system/empty_response/prologue）：延后场景下发送 publishedSnapshot 中的值，
    // 防止端用户在 RAGFlow 路径上立即看到新提示词。
    const remoteAuditValues = shouldDeferAuditFields
      ? {
        system: persistedBefore?.systemPrompt ?? knowledgeBaseLLM.systemPrompt,
        emptyResponse: persistedBefore?.emptyResponse ?? knowledgeBaseLLM.emptyResponse,
        prologue: persistedBefore?.prologue ?? knowledgeBaseLLM.prologue,
      }
      : {
        system: input.systemPrompt,
        emptyResponse: input.emptyResponse,
        prologue: input.prologue,
      };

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
          system: remoteAuditValues.system,
          empty_response: remoteAuditValues.emptyResponse,
          prologue: remoteAuditValues.prologue,
          self_rag:input.selfRag,
          parameters:[{ key: "knowledge", optional: false }],
          quote:input.quote,
        },
        rerank_id: "BAAI/bge-reranker-v2-m3",
      };

      try {
        await fetch(process.env.REMOTE_URL + "/v1/dialog/set", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(updatePayload),
        });

      } catch (error: any) {
        return {
          status: "error",
          message:error.message,
          knowledgeBaseLLMId: knowledgeBaseLLM.id,
        };
      }
    }


    // ========== 计算 after 快照并按角色处理审核记录 ==========
    // 已发布场景下，按「input 想要的状态」构造 after（无论是否实际落库）。
    // 系统管理员代提 → 直接生效 + 留痕；作者 → 更新现有 pending 审核或创建新审核。
    if (isPublishedBefore && foundUser) {
      const desiredLLMForSnapshot = {
        systemPrompt: input.systemPrompt,
        prologue: input.prologue,
        emptyResponse: input.emptyResponse,
        prompt: knowledgeBaseLLM.prompt,
      };
      const auditAfter = buildSnapshot(knowledgeBase, desiredLLMForSnapshot, currentDocs ?? undefined);
      const changed = diffSnapshots(auditBefore, auditAfter);

      if (changed.length > 0) {
        if (isAdminDirectEdit) {
          // spec 5.9：系统管理员代提编辑 — 直接生效 + 留痕
          // 若该 KB 已存在待审版本，管理员的代提覆盖之，将旧 pending 标记为 cancelled
          // 以释放唯一约束 unique_pending_kb（每 KB 最多一条 pending）
          const existingPending = await em.findOne(KnowledgeBaseAudit, {
            knowledgeBaseId: knowledgeBase.id,
            status: AuditStatus.PENDING,
          });
          if (existingPending) {
            existingPending.status = AuditStatus.CANCELLED;
            existingPending.remark = (existingPending.remark ?? "") + "（被管理员代提编辑覆盖）";
            existingPending.updateTime = new Date();
            await em.persistAndFlush(existingPending);
          }

          knowledgeBase.publishedSnapshot = serializeSnapshot(auditAfter);
          const approvedAudit = new KnowledgeBaseAudit({
            knowledgeBaseId: knowledgeBase.id,
            applicantId: foundUser.id,
            status: AuditStatus.APPROVED,
            remark: `管理员代提编辑（${changed.join("、")}）`,
            triggerReason: AuditTriggerReason.ADMIN_EDIT,
            beforeSnapshot: serializeSnapshot(auditBefore),
            afterSnapshot: serializeSnapshot(auditAfter),
          });
          approvedAudit.auditorId = foundUser.id;
          approvedAudit.auditTime = new Date();
          await em.persistAndFlush([knowledgeBase, approvedAudit]);
        } else {
          const existingPending = await em.findOne(KnowledgeBaseAudit, {
            knowledgeBaseId: knowledgeBase.id,
            status: AuditStatus.PENDING,
          });

          if (existingPending) {
            existingPending.afterSnapshot = serializeSnapshot(auditAfter);
            existingPending.editedAfterSnapshot = undefined;
            existingPending.updateTime = new Date();
            await em.persistAndFlush(existingPending);
          } else {
            const triggerReason = knowledgeBase.publishedSnapshot
              ? AuditTriggerReason.UPDATE
              : AuditTriggerReason.CREATE;
            const newAudit = new KnowledgeBaseAudit({
              knowledgeBaseId: knowledgeBase.id,
              applicantId: foundUser.id,
              status: AuditStatus.PENDING,
              remark: `更新公开智能体的审核字段（${changed.join("、")}）`,
              triggerReason,
              beforeSnapshot: serializeSnapshot(auditBefore),
              afterSnapshot: serializeSnapshot(auditAfter),
            });
            await em.persistAndFlush(newAudit);
          }
        }
      }
    }

    return {
      status: "success",
      message: knowledgeBaseLLM ? "LLM配置更新成功" : "LLM配置创建成功",
      knowledgeBaseLLMId: knowledgeBaseLLM.id,
    };
  });
