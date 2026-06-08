// 5.9：系统管理员代提编辑 —— 直接修改 KB 审核字段，免审，同时创建 status=APPROVED + triggerReason='admin_edit'
// 的审核行作为「已生效记录」留痕。
//
// 前提：该 KB 当前无 PENDING 审核（spec 5.9：「审核中，请先通过或驳回再代提」）。
import { EntityManager } from "@mikro-orm/core";
import { TRPCError } from "@trpc/server";
import { KnowledgeBase, PublishStatus } from "src/server/db/entities/knowledgeBase";
import {
  AuditStatus,
  AuditTriggerReason,
  KnowledgeBaseAudit,
} from "src/server/db/entities/KnowledgeBaseAudit";
import { KnowledgeBaseLLM } from "src/server/db/entities/knowledgeBaseLLM";
import { adminAuthProcedure } from "src/server/trpc/procedure/base";
import {
  buildSnapshot,
  diffSnapshots,
  parseSnapshot,
  serializeSnapshot,
} from "src/server/utils/auditFields";
import { forkEntityManager } from "src/utils/getOrm";
import { z } from "zod";

export const AdminDirectEditInput = z.object({
  knowledgeBaseId: z.number(),
  name: z.string().optional(),
  description: z.string().optional(),
  permission: z.enum(["team", "public", "me"]).optional(),
  coverImage: z.string().optional(),
  systemPrompt: z.string().optional(),
  prologue: z.string().optional(),
  emptyResponse: z.string().optional(),
  prompt: z.string().optional(),
});

export const adminDirectEdit = adminAuthProcedure
  .meta({
    openapi: {
      method: "POST",
      path: "/knowledgeAudit/admin-edit",
      tags: ["knowledgeAudit"],
      summary: "系统管理员代提编辑（直接生效）",
    },
  })
  .input(AdminDirectEditInput)
  .output(z.object({ status: z.string(), message: z.string(), data: z.object({ auditId: z.number() }) }))
  .mutation(async ({ input, ctx: { user } }) => {
    const em: EntityManager = await forkEntityManager();

    const kb = await em.findOne(KnowledgeBase, { id: input.knowledgeBaseId });
    if (!kb) {
      throw new TRPCError({ code: "NOT_FOUND", message: "智能体未找到" });
    }
    if (kb.publishStatus === PublishStatus.BANNED) {
      throw new TRPCError({ code: "FORBIDDEN", message: "该智能体已被永久封禁，无法编辑" });
    }

    const pending = await em.findOne(KnowledgeBaseAudit, {
      knowledgeBaseId: kb.id,
      status: AuditStatus.PENDING,
    });
    if (pending) {
      throw new TRPCError({ code: "BAD_REQUEST", message: "审核中，请先通过或驳回再代提" });
    }

    const llm = await em.findOne(KnowledgeBaseLLM, { knowledgeBase: kb });

    const before = parseSnapshot(kb.publishedSnapshot) ?? buildSnapshot(kb, llm ?? undefined);
    const after = { ...before };
    if (input.name !== undefined) { kb.name = input.name; after.name = input.name; }
    if (input.description !== undefined) { kb.description = input.description; after.description = input.description; }
    if (input.permission !== undefined) { kb.permission = input.permission; after.permission = input.permission; }
    if (input.coverImage !== undefined) { kb.coverImage = input.coverImage; after.coverImage = input.coverImage; }
    if (llm) {
      if (input.systemPrompt !== undefined)
      { llm.systemPrompt = input.systemPrompt; after.systemPrompt = input.systemPrompt; }
      if (input.prologue !== undefined) { llm.prologue = input.prologue; after.prologue = input.prologue; }
      if (input.emptyResponse !== undefined) {
        llm.emptyResponse = input.emptyResponse;
        after.emptyResponse = input.emptyResponse;
      }
      if (input.prompt !== undefined) { llm.prompt = input.prompt; after.prompt = input.prompt; }
    }

    if (diffSnapshots(before, after).length === 0) {
      throw new TRPCError({ code: "BAD_REQUEST", message: "审核字段无变更" });
    }

    // 直接刷新 publishedSnapshot（代提即生效）
    kb.publishedSnapshot = serializeSnapshot(after);

    const audit = new KnowledgeBaseAudit({
      knowledgeBaseId: kb.id,
      applicantId: user.id,
      status: AuditStatus.APPROVED,
      auditorId: user.id,
      auditTime: new Date(),
      triggerReason: AuditTriggerReason.ADMIN_EDIT,
      beforeSnapshot: serializeSnapshot(before),
      afterSnapshot: serializeSnapshot(after),
    });
    em.persist(audit);

    await em.flush();

    return {
      status: "success",
      message: "已直接生效",
      data: { auditId: audit.id },
    };
  });
