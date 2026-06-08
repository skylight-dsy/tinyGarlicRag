// src/server/trpc/routes/knowledgeAudit/approveAudit.ts
import { EntityManager } from "@mikro-orm/core";
import { TRPCError } from "@trpc/server";
import fetch from "node-fetch";
import { ConversationList } from "src/server/db/entities/conversationList";
import { KnowledgeBase, PublishStatus } from "src/server/db/entities/knowledgeBase";
import { AuditStatus, KnowledgeBaseAudit } from "src/server/db/entities/KnowledgeBaseAudit";
import { KnowledgeBaseLLM } from "src/server/db/entities/knowledgeBaseLLM";
import { KnowledgeBaseUserRelation } from "src/server/db/entities/knowledgeBaseUserRelation";
import { User } from "src/server/db/entities/user";
import { adminAuthProcedure } from "src/server/trpc/procedure/base";
import { diffDocuments, parseSnapshot, serializeSnapshot } from "src/server/utils/auditFields";
import { batchOp, enableDocument, removeDocument } from "src/server/utils/ragflowDocs";
import { forkEntityManager } from "src/utils/getOrm";
import { z } from "zod";

export const ApproveAuditSchema = z.object({
  id: z.number(),
});

export const ApproveAuditResponseSchema = z.object({
  status: z.string(),
  message: z.string(),
});

export const approveAudit = adminAuthProcedure
  .meta({
    openapi: {
      method: "POST",
      path: "/knowledgeAudit/approve",
      tags: ["knowledgeAudit"],
      summary: "审核通过智能体",
    },
  })
  .input(ApproveAuditSchema)
  .output(ApproveAuditResponseSchema)
  .mutation(async ({ input, ctx: { user } }) => {
    const em: EntityManager = await forkEntityManager();

    const audit = await em.findOne(KnowledgeBaseAudit, { id: input.id });
    if (!audit) {
      throw new TRPCError({ code: "NOT_FOUND", message: "审核记录未找到" });
    }

    if (audit.status !== AuditStatus.PENDING) {
      throw new TRPCError({ code: "BAD_REQUEST", message: "该记录已被处理" });
    }

    audit.status = AuditStatus.APPROVED;
    audit.auditorId = user.id;
    audit.auditTime = new Date();

    // 取最终落库快照：管理员内联编辑过则用 editedAfterSnapshot，否则用 afterSnapshot
    const finalSnapshot = parseSnapshot(audit.editedAfterSnapshot) ?? parseSnapshot(audit.afterSnapshot);
    const beforeSnapshot = parseSnapshot(audit.beforeSnapshot);

    const knowledgeBase = await em.findOne(KnowledgeBase, { id: audit.knowledgeBaseId });
    let knowledgeBaseLLM: KnowledgeBaseLLM | null = null;
    if (knowledgeBase) {
      knowledgeBaseLLM = await em.findOne(KnowledgeBaseLLM, { knowledgeBase });
      // 写回审核字段 + 缓存为 publishedSnapshot（双版本语义：端用户读它）
      if (finalSnapshot) {
        if (finalSnapshot.name !== undefined) knowledgeBase.name = finalSnapshot.name;
        if (finalSnapshot.description !== undefined) knowledgeBase.description = finalSnapshot.description;
        if (finalSnapshot.permission !== undefined) {
          knowledgeBase.permission = finalSnapshot.permission as "team" | "public" | "me";
        }
        if (finalSnapshot.coverImage !== undefined) knowledgeBase.coverImage = finalSnapshot.coverImage;
        // LLM 审核字段：在通过时一并落库（作者编辑时仅记入 afterSnapshot）
        if (knowledgeBaseLLM) {
          if (finalSnapshot.systemPrompt !== undefined) {
            knowledgeBaseLLM.systemPrompt = finalSnapshot.systemPrompt;
          }
          if (finalSnapshot.prologue !== undefined) {
            knowledgeBaseLLM.prologue = finalSnapshot.prologue;
          }
          if (finalSnapshot.emptyResponse !== undefined) {
            knowledgeBaseLLM.emptyResponse = finalSnapshot.emptyResponse;
          }
          if (knowledgeBaseLLM.permission !== undefined && finalSnapshot.permission !== undefined) {
            knowledgeBaseLLM.permission = finalSnapshot.permission;
          }
        }
        knowledgeBase.publishedSnapshot = serializeSnapshot(finalSnapshot);
      }
      // 草稿态首次审核通过 → 升 published
      if (knowledgeBase.publishStatus === PublishStatus.DRAFT) {
        knowledgeBase.publishStatus = PublishStatus.PUBLISHED;
        knowledgeBase.isPublished = true;
      }
      // spec 5.10：管理员强制下架后，作者修改并重提，审核通过后自动恢复发布
      if (knowledgeBase.publishStatus === PublishStatus.TAKEDOWN
        && knowledgeBase.takedownActor === "admin") {
        knowledgeBase.publishStatus = PublishStatus.PUBLISHED;
        knowledgeBase.isPublished = true;
        knowledgeBase.takedownReason = undefined;
        knowledgeBase.takedownBy = undefined;
        knowledgeBase.takedownTime = undefined;
        knowledgeBase.takedownActor = undefined;
      }
      // 清空驳回留痕
      knowledgeBase.lastRejectReason = undefined;
      knowledgeBase.lastRejectTime = undefined;
    }

    await em.flush();

    // ========== permission 改为 team 时补充团队成员关系 ==========
    // 作者编辑时该写入被延后，approve 时统一兜底（已存在的关系跳过，不重复添加）
    if (knowledgeBase && finalSnapshot?.permission === "team") {
      const allUsers = await em.find(User, {});
      const relations: KnowledgeBaseUserRelation[] = [];
      for (const u of allUsers) {
        const existingRelation = await em.findOne(KnowledgeBaseUserRelation, {
          knowledgeBase,
          user: u,
        });
        if (!existingRelation) {
          relations.push(new KnowledgeBaseUserRelation({
            knowledgeBase,
            user: u,
            isAdmin: u.id === knowledgeBase.userId,
            createTime: new Date(),
          }));
        }
      }
      if (relations.length > 0) {
        await em.persistAndFlush(relations);
      }
    }

    // ========== 同步审核字段到 RAGFlow 远端 ==========
    // 作者编辑时审核字段未直接写远端，统一在审核通过时同步。
    if (knowledgeBase && finalSnapshot) {
      try {
        // 1. /v1/kb/update —— 同步 KB 审核字段（name/description/permission/coverImage）
        await fetch(process.env.REMOTE_URL + "/v1/kb/update", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            kb_id: knowledgeBase.knowledgeBaseId,
            name: finalSnapshot.name ?? knowledgeBase.name,
            avatar: finalSnapshot.coverImage ?? knowledgeBase.coverImage ?? "",
            description: finalSnapshot.description ?? knowledgeBase.description ?? null,
            permission: finalSnapshot.permission ?? knowledgeBase.permission ?? "me",
          }),
        });

        // 2. /v1/dialog/set —— 同步 LLM 审核字段（systemPrompt/prologue/emptyResponse）到所有关联会话
        if (knowledgeBaseLLM) {
          const conversations = await em.find(ConversationList, {
            knowledgeBaseId: knowledgeBase.id,
          });
          for (const conversation of conversations) {
            await fetch(process.env.REMOTE_URL + "/v1/dialog/set", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                dialog_id: conversation.dialogID,
                llm_id: knowledgeBaseLLM.llmId,
                kb_ids: [knowledgeBase.knowledgeBaseId],
                name: conversation.conversationName,
                llm_setting: knowledgeBaseLLM.llmSetting,
                top_n: knowledgeBaseLLM.topN,
                top_k: knowledgeBaseLLM.topK,
                similarity_threshold: knowledgeBaseLLM.similarityThreshold,
                vector_similarity_weight: knowledgeBaseLLM.vectorSimilarityWeight,
                prompt_config: {
                  system: finalSnapshot.systemPrompt ?? knowledgeBaseLLM.systemPrompt,
                  empty_response: finalSnapshot.emptyResponse ?? knowledgeBaseLLM.emptyResponse,
                  prologue: finalSnapshot.prologue ?? knowledgeBaseLLM.prologue,
                  self_rag: knowledgeBaseLLM.selfRag,
                  parameters: [{ key: "knowledge", optional: false }],
                  quote: knowledgeBaseLLM.quote,
                },
                rerank_id: "BAAI/bge-reranker-v2-m3",
              }),
            });
          }
        }
      } catch (error) {
        console.error("审核通过后 RAGFlow 同步失败:", error);
        // 远端同步失败不阻塞通过流程，但记录日志便于排查
      }
    }

    // ========== 应用数据集 diff ==========
    // 待审期间：新增的文档已在 RAGFlow 中 disable，需 enable；
    // 待审期间：删除的文档仅在 afterSnapshot 中移除并 disable，通过时真正 rm。
    if (finalSnapshot) {
      const { added, removed } = diffDocuments(beforeSnapshot?.documents, finalSnapshot.documents);
      if (added.length > 0) {
        const r = await batchOp(added.map((d) => d.id), enableDocument);
        if (r.failed.length > 0) {
          console.warn(`审核通过启用新增文档失败: ${r.failed.join(", ")}`);
        }
      }
      if (removed.length > 0) {
        const r = await batchOp(removed.map((d) => d.id), removeDocument);
        if (r.failed.length > 0) {
          console.warn(`审核通过删除文档失败: ${r.failed.join(", ")}`);
        }
      }
    }

    return {
      status: "success",
      message: "审核通过成功",
    };
  });
