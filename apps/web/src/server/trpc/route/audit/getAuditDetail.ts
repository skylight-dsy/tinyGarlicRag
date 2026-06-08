import { EntityManager } from "@mikro-orm/core";
import { TRPCError } from "@trpc/server";
import { KnowledgeBase } from "src/server/db/entities/knowledgeBase";
import { AuditStatus, KnowledgeBaseAudit } from "src/server/db/entities/KnowledgeBaseAudit";
import { KnowledgeBaseLLM } from "src/server/db/entities/knowledgeBaseLLM";
import { Role, User } from "src/server/db/entities/user";
import { authProcedure } from "src/server/trpc/procedure/base";
import { buildSnapshot, parseSnapshot } from "src/server/utils/auditFields";
import { forkEntityManager } from "src/utils/getOrm";
import { z } from "zod";

const AuditDocumentSchema = z.object({
  id: z.string(),
  name: z.string(),
});

const SnapshotSchema = z.object({
  name: z.string().optional(),
  description: z.string().optional(),
  permission: z.string().optional(),
  coverImage: z.string().optional(),
  systemPrompt: z.string().optional(),
  prologue: z.string().optional(),
  emptyResponse: z.string().optional(),
  prompt: z.string().optional(),
  documents: z.array(AuditDocumentSchema).optional(),
}).nullable();

export const GetAuditDetailInput = z.object({
  id: z.number(),
});

export const GetAuditDetailOutput = z.object({
  status: z.string(),
  data: z.object({
    id: z.number(),
    knowledgeBaseId: z.number(),
    status: z.string(),
    triggerReason: z.string(),
    rejectReason: z.string().nullable(),
    remark: z.string().nullable(),
    createTime: z.date().nullable(),
    auditTime: z.date().nullable(),
    beforeSnapshot: SnapshotSchema,
    afterSnapshot: SnapshotSchema,
    editedAfterSnapshot: SnapshotSchema,
    knowledgeBase: z.object({
      id: z.number(),
      name: z.string(),
      description: z.string().nullable(),
      coverImage: z.string().nullable(),
      knowledgeBaseId: z.string().nullable(),
    }).nullable(),
    applicant: z.object({
      id: z.number(),
      name: z.string(),
      department: z.object({ name: z.string() }).nullable(),
    }).nullable(),
    auditor: z.object({ id: z.number(), name: z.string() }).nullable(),
  }),
});

export const getAuditDetail = authProcedure
  .meta({
    openapi: {
      method: "GET",
      path: "/knowledgeAudit/detail",
      tags: ["knowledgeAudit"],
      summary: "审核详情（diff）",
    },
  })
  .input(GetAuditDetailInput)
  .output(GetAuditDetailOutput)
  .query(async ({ input, ctx: { user } }) => {
    const em: EntityManager = await forkEntityManager();

    const audit = await em.findOne(KnowledgeBaseAudit, { id: input.id });
    if (!audit) {
      throw new TRPCError({ code: "NOT_FOUND", message: "审核记录未找到" });
    }

    const isAdmin = user.role === Role.ADMIN;
    const isApplicant = audit.applicantId === user.id;
    if (!isAdmin && !isApplicant) {
      throw new TRPCError({ code: "FORBIDDEN", message: "无权查看该审核详情" });
    }

    const kb = await em.findOne(KnowledgeBase, { id: audit.knowledgeBaseId });
    const applicant = await em.findOne(User, { id: audit.applicantId }, { populate: ["department"]});
    const auditor = audit.auditorId ? await em.findOne(User, { id: audit.auditorId }) : null;
    const llm = kb ? await em.findOne(KnowledgeBaseLLM, { knowledgeBase: kb }) : null;

    // 快照解析 + 回退
    // - before 优先使用审核行存储；若为空回退到 KB.publishedSnapshot（最近一次审核通过的版本）
    // - after  优先使用审核行存储；PENDING 状态下若为空回退到当前 KB+LLM 实时值
    //   （兼容遗留 audit 行：早期版本未持久化快照）
    let beforeSnap = parseSnapshot(audit.beforeSnapshot);
    if (beforeSnap === null && kb?.publishedSnapshot) {
      beforeSnap = parseSnapshot(kb.publishedSnapshot);
    }

    let afterSnap = parseSnapshot(audit.afterSnapshot);
    if (afterSnap === null && kb && audit.status === AuditStatus.PENDING) {
      afterSnap = buildSnapshot(kb, llm ?? undefined);
    }

    return {
      status: "success",
      data: {
        id: audit.id,
        knowledgeBaseId: audit.knowledgeBaseId,
        status: audit.status,
        triggerReason: audit.triggerReason,
        rejectReason: audit.rejectReason ?? null,
        remark: audit.remark ?? null,
        createTime: audit.createTime ?? null,
        auditTime: audit.auditTime ?? null,
        beforeSnapshot: beforeSnap,
        afterSnapshot: afterSnap,
        editedAfterSnapshot: parseSnapshot(audit.editedAfterSnapshot),
        knowledgeBase: kb ? {
          id: kb.id,
          name: kb.name,
          description: kb.description ?? null,
          coverImage: kb.coverImage ?? null,
          knowledgeBaseId: kb.knowledgeBaseId ?? null,
        } : null,
        applicant: applicant ? {
          id: applicant.id,
          name: applicant.name,
          department: applicant.department ? { name: applicant.department.name } : null,
        } : null,
        auditor: auditor ? { id: auditor.id, name: auditor.name } : null,
      },
    };
  });
