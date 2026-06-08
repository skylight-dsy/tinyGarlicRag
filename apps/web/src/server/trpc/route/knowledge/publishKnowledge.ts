import { EntityManager } from "@mikro-orm/core";
import { TRPCError } from "@trpc/server";
import { KnowledgeBase } from "src/server/db/entities/knowledgeBase";
import { AuditStatus, AuditTriggerReason, KnowledgeBaseAudit } from "src/server/db/entities/KnowledgeBaseAudit";
import { KnowledgeBaseLLM } from "src/server/db/entities/knowledgeBaseLLM";
import { User } from "src/server/db/entities/user";
import { libraryAdminAuthProcedure } from "src/server/trpc/procedure/base";
import { buildSnapshot, parseSnapshot, serializeSnapshot } from "src/server/utils/auditFields";
import { fetchKbDocuments } from "src/server/utils/fetchKbDocuments";
import { forkEntityManager } from "src/utils/getOrm";
import { z } from "zod";

// 定义响应模式
export const TogglePublishResponseSchema = z.object({
  status: z.string(),
  message: z.string(),
  needAudit: z.boolean().optional(),
  auditId: z.number().optional(),
});

// 定义函数来发布或取消发布智能体
export const togglePublishKnowledgeBase = libraryAdminAuthProcedure
  .meta({
    openapi: {
      method: "POST",
      path: "/knowledge-base/toggle-publish",
      tags: ["knowledge-base"],
      summary: "发布或取消发布智能体",
    },
  })
  .input(z.object({
    knowledgeBaseId: z.number(),
    isPublished: z.boolean(),
  }))
  .output(TogglePublishResponseSchema)
  .mutation(async ({ input, ctx: { user } }) => {
    const em: EntityManager = await forkEntityManager();
    const { knowledgeBaseId, isPublished } = input;

    // 验证用户是否存在
    const foundUser = await em.findOne(User, { id: user?.id });
    if (!foundUser) {
      throw new TRPCError({ code: "NOT_FOUND", message: "用户未找到" });
    }

    // 查找要更新的智能体
    const knowledgeBase = await em.findOne(KnowledgeBase, { id: knowledgeBaseId });
    if (!knowledgeBase) {
      throw new TRPCError({ code: "NOT_FOUND", message: "智能体未找到" });
    }

    // 如果是要发布智能体
    if (isPublished) {
      // 检查智能体是否为公开权限
      const isPublicAccess = knowledgeBase.permission === "public";

      if (isPublicAccess) {
        // 公开智能体需要审核，无论用户身份是什么

        // 查找该智能体最新的审核记录
        const latestAudit = await em.findOne(
          KnowledgeBaseAudit,
          { knowledgeBaseId },
          { orderBy: { createTime: "DESC" } },
        );

        // 检查是否有待审核的记录
        if (latestAudit && latestAudit.status === AuditStatus.PENDING) {
          throw new TRPCError({
            code: "FORBIDDEN",
            message: "智能体正在审核中，请等待审核结果",
          });
        }

        // 检查是否已通过审核
        if (latestAudit && latestAudit.status === AuditStatus.APPROVED) {
          // 已通过审核，可以直接发布
          knowledgeBase.isPublished = true;
          await em.persistAndFlush(knowledgeBase);

          return {
            status: "success",
            message: "智能体已发布",
            needAudit: false,
          };
        }

        // 没有审核记录 或 审核被拒绝/取消，需要创建新的审核申请
        // 完整捕获 before/after 快照供审核 diff 使用
        const llm = await em.findOne(KnowledgeBaseLLM, { knowledgeBase });
        const beforeSnap = parseSnapshot(knowledgeBase.publishedSnapshot);
        const currentDocs = await fetchKbDocuments(knowledgeBase.knowledgeBaseId);
        const afterSnap = buildSnapshot(knowledgeBase, llm ?? undefined, currentDocs ?? undefined);
        const triggerReason = beforeSnap === null
          ? AuditTriggerReason.CREATE
          : AuditTriggerReason.UPDATE;

        const newAudit = new KnowledgeBaseAudit({
          knowledgeBaseId: knowledgeBase.id,
          applicantId: foundUser.id,
          status: AuditStatus.PENDING,
          remark: `申请发布公开智能体：${knowledgeBase.name}`,
          triggerReason,
          beforeSnapshot: serializeSnapshot(beforeSnap),
          afterSnapshot: serializeSnapshot(afterSnap),
        });

        await em.persistAndFlush(newAudit);

        return {
          status: "pending",
          message: "公开智能体需要审核，已提交审核申请，请等待管理员审核",
          needAudit: true,
          auditId: newAudit.id,
        };
      } else {
        // 非公开智能体（team/me），可以直接发布
        knowledgeBase.isPublished = true;
        await em.persistAndFlush(knowledgeBase);

        return {
          status: "success",
          message: "智能体已发布",
          needAudit: false,
        };
      }
    } else {
      // 取消发布，直接执行
      knowledgeBase.isPublished = false;
      await em.persistAndFlush(knowledgeBase);

      return {
        status: "success",
        message: "智能体已取消发布",
        needAudit: false,
      };
    }
  });
