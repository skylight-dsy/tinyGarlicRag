// 为详情页 banner 提供数据：返回某 KB 当前的 pending 审核（如有）+ 最近一次 rejected。
import { EntityManager } from "@mikro-orm/core";
import { TRPCError } from "@trpc/server";
import { KnowledgeBase } from "src/server/db/entities/knowledgeBase";
import { AuditStatus, KnowledgeBaseAudit } from "src/server/db/entities/KnowledgeBaseAudit";
import { Role } from "src/server/db/entities/user";
import { authProcedure } from "src/server/trpc/procedure/base";
import { forkEntityManager } from "src/utils/getOrm";
import { z } from "zod";

const AuditSummarySchema = z.object({
  id: z.number(),
  status: z.string(),
  triggerReason: z.string(),
  rejectReason: z.string().nullable(),
  createTime: z.date().nullable(),
  auditTime: z.date().nullable(),
}).nullable();

const PlatformActionSchema = z.object({
  reason: z.string(),
  time: z.date().nullable(),
}).nullable();

export const getActiveAuditForKB = authProcedure
  .meta({
    openapi: {
      method: "GET",
      path: "/knowledgeAudit/active",
      tags: ["knowledgeAudit"],
      summary: "获取某智能体当前的审核态（pending + 最近 rejected）",
    },
  })
  .input(z.object({ knowledgeBaseId: z.number() }))
  .output(z.object({
    status: z.string(),
    data: z.object({
      publishStatus: z.string(),
      pending: AuditSummarySchema,
      lastRejected: AuditSummarySchema,
      lastRejectReason: z.string().nullable(),
      lastRejectTime: z.date().nullable(),
      takedown: PlatformActionSchema,
      banned: PlatformActionSchema,
    }),
  }))
  .query(async ({ input, ctx: { user } }) => {
    const em: EntityManager = await forkEntityManager();

    const kb = await em.findOne(KnowledgeBase, { id: input.knowledgeBaseId });
    if (!kb) {
      throw new TRPCError({ code: "NOT_FOUND", message: "智能体未找到" });
    }

    const isAdmin = user.role === Role.ADMIN;
    const isOwner = kb.userId === user.id;
    const isLibAdmin = user.role === Role.LIBRARY_ADMIN;
    if (!isAdmin && !isOwner && !isLibAdmin) {
      throw new TRPCError({ code: "FORBIDDEN", message: "无权查看" });
    }

    const pending = await em.findOne(
      KnowledgeBaseAudit,
      { knowledgeBaseId: kb.id, status: AuditStatus.PENDING },
      { orderBy: { createTime: "DESC" } },
    );
    // 仅当最近一次终态审核为 REJECTED 时才视为"上次驳回"；
    // 若之后已被 APPROVED 覆盖，则驳回已失效，不再展示。
    const lastTerminal = await em.findOne(
      KnowledgeBaseAudit,
      { knowledgeBaseId: kb.id, status: { $in: [AuditStatus.REJECTED, AuditStatus.APPROVED]} },
      { orderBy: { createTime: "DESC" } },
    );
    const lastRejected = lastTerminal?.status === AuditStatus.REJECTED ? lastTerminal : null;

    const toSummary = (a: KnowledgeBaseAudit | null) => a ? {
      id: a.id,
      status: a.status,
      triggerReason: a.triggerReason,
      rejectReason: a.rejectReason ?? null,
      createTime: a.createTime ?? null,
      auditTime: a.auditTime ?? null,
    } : null;

    return {
      status: "success",
      data: {
        publishStatus: kb.publishStatus,
        pending: toSummary(pending),
        lastRejected: toSummary(lastRejected),
        lastRejectReason: kb.lastRejectReason ?? null,
        lastRejectTime: kb.lastRejectTime ?? null,
        takedown: kb.takedownReason ? {
          reason: kb.takedownReason,
          time: kb.takedownTime ?? null,
        } : null,
        banned: kb.bannedReason ? {
          reason: kb.bannedReason,
          time: kb.bannedTime ?? null,
        } : null,
      },
    };
  });
