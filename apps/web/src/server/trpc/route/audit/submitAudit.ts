// src/server/trpc/routes/knowledgeAudit/submitAudit.ts
import { EntityManager } from "@mikro-orm/core";
import { TRPCError } from "@trpc/server";
import { KnowledgeBase, PublishStatus } from "src/server/db/entities/knowledgeBase";
import { AuditStatus, AuditTriggerReason, KnowledgeBaseAudit } from "src/server/db/entities/KnowledgeBaseAudit";
import { KnowledgeBaseLLM } from "src/server/db/entities/knowledgeBaseLLM";
import { Role } from "src/server/db/entities/user";
import { authProcedure } from "src/server/trpc/procedure/base";
import {
  AuditSnapshot,
  buildSnapshot,
  diffSnapshots,
  parseSnapshot,
  serializeSnapshot,
} from "src/server/utils/auditFields";
import { fetchKbDocuments } from "src/server/utils/fetchKbDocuments";
import { forkEntityManager } from "src/utils/getOrm";
import { z } from "zod";

// 定义输入模式
export const SubmitAuditSchema = z.object({
  knowledgeBaseId: z.number(),
  remark: z.string().max(500).optional(),
});

// 定义响应模式
export const SubmitAuditResponseSchema = z.object({
  status: z.string(),
  message: z.string(),
  data: z.object({
    auditId: z.number(),
  }).optional(),
});

export const submitAudit = authProcedure
  .meta({
    openapi: {
      method: "POST",
      path: "/knowledgeAudit/submit",
      tags: ["knowledgeAudit"],
      summary: "提交智能体审核申请",
    },
  })
  .input(SubmitAuditSchema)
  .output(SubmitAuditResponseSchema)
  .mutation(async ({ input, ctx: { user } }) => {
    const em: EntityManager = await forkEntityManager();

    const knowledgeBase = await em.findOne(KnowledgeBase, { id: input.knowledgeBaseId });
    if (!knowledgeBase) {
      throw new TRPCError({ code: "NOT_FOUND", message: "智能体未找到" });
    }

    const isAdmin = user.role === Role.ADMIN;
    if (knowledgeBase.userId !== user.id && !isAdmin) {
      throw new TRPCError({ code: "FORBIDDEN", message: "只能提交自己创建的智能体审核" });
    }

    // spec 5.12：已封禁智能体不能提交审核（终态）
    if (knowledgeBase.publishStatus === PublishStatus.BANNED) {
      throw new TRPCError({ code: "FORBIDDEN", message: "该智能体已被永久封禁，无法提交审核" });
    }

    const existingAudit = await em.findOne(KnowledgeBaseAudit, {
      knowledgeBaseId: input.knowledgeBaseId,
      status: AuditStatus.PENDING,
    });

    if (existingAudit) {
      throw new TRPCError({ code: "BAD_REQUEST", message: "该智能体已有待审核的申请" });
    }

    const llm = await em.findOne(KnowledgeBaseLLM, { knowledgeBase });

    const before: AuditSnapshot | null = parseSnapshot(knowledgeBase.publishedSnapshot);
    // 抓取当前文档清单作为 after.documents；失败回退 undefined（不参与 diff）
    const currentDocs = await fetchKbDocuments(knowledgeBase.knowledgeBaseId);
    const after: AuditSnapshot = buildSnapshot(
      knowledgeBase,
      llm ?? undefined,
      currentDocs ?? undefined,
    );

    const changed = diffSnapshots(before, after);
    const triggerReason = before === null ? AuditTriggerReason.CREATE : AuditTriggerReason.UPDATE;
    if (triggerReason === AuditTriggerReason.UPDATE && changed.length === 0) {
      throw new TRPCError({ code: "BAD_REQUEST", message: "审核字段无变更，无需提交" });
    }

    const audit = new KnowledgeBaseAudit({
      knowledgeBaseId: input.knowledgeBaseId,
      applicantId: user.id,
      status: AuditStatus.PENDING,
      remark: input.remark,
      triggerReason,
      beforeSnapshot: serializeSnapshot(before),
      afterSnapshot: serializeSnapshot(after),
    });

    em.persist(audit);
    await em.flush();

    return {
      status: "success",
      message: "审核申请提交成功",
      data: {
        auditId: audit.id,
      },
    };
  });
