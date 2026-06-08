// 5.5：作者主动下架 / 重新发布。
// - 作者把 publishStatus 从 'published' 切回 'draft'（自下架），或反过来。
// - 切回 'published' 的前提：曾经至少有一次审核通过（即存在 publishedSnapshot），否则需要走 submitAudit。
// - BANNED 不允许在此处操作。
import { EntityManager } from "@mikro-orm/core";
import { TRPCError } from "@trpc/server";
import { KnowledgeBase, PublishStatus } from "src/server/db/entities/knowledgeBase";
import { Role } from "src/server/db/entities/user";
import { libraryAdminAuthProcedure } from "src/server/trpc/procedure/base";
import { forkEntityManager } from "src/utils/getOrm";
import { z } from "zod";

export const SetPublishStatusInput = z.object({
  knowledgeBaseId: z.number(),
  publishStatus: z.enum(["draft", "published"]),
});

export const setPublishStatus = libraryAdminAuthProcedure
  .meta({
    openapi: {
      method: "POST",
      path: "/knowledge-base/set-publish-status",
      tags: ["knowledge-base"],
      summary: "作者主动下架/重新发布（不走审核）",
    },
  })
  .input(SetPublishStatusInput)
  .output(z.object({ status: z.string(), message: z.string(), publishStatus: z.string() }))
  .mutation(async ({ input, ctx: { user } }) => {
    const em: EntityManager = await forkEntityManager();
    const kb = await em.findOne(KnowledgeBase, { id: input.knowledgeBaseId });
    if (!kb) {
      throw new TRPCError({ code: "NOT_FOUND", message: "智能体未找到" });
    }

    const isAuthor = kb.userId === user.id;
    const isAdmin = user.role === Role.ADMIN;
    if (!isAuthor && !isAdmin) {
      throw new TRPCError({ code: "FORBIDDEN", message: "仅作者或系统管理员可操作" });
    }

    if (kb.publishStatus === PublishStatus.BANNED) {
      throw new TRPCError({ code: "FORBIDDEN", message: "该智能体已被永久封禁" });
    }
    if (kb.publishStatus === PublishStatus.TAKEDOWN && !isAdmin) {
      throw new TRPCError({ code: "FORBIDDEN", message: "智能体已被管理员强制下架，请联系管理员恢复" });
    }

    const targetStatus = input.publishStatus === "published" ? PublishStatus.PUBLISHED : PublishStatus.DRAFT;

    if (kb.publishStatus === targetStatus) {
      return {
        status: "success",
        message: "状态未变化",
        publishStatus: targetStatus,
      };
    }

    // 重新发布前提：必须曾经审核通过（即存在 publishedSnapshot）。
    // 该约束适用于所有角色 —— 系统管理员若需直接发布新草稿，应走 submitAudit + approveAudit
    // 完整链路；本路由仅负责"已批准 KB 在草稿/已发布之间的自助切换"。
    if (targetStatus === PublishStatus.PUBLISHED && !kb.publishedSnapshot) {
      throw new TRPCError({
        code: "BAD_REQUEST",
        message: "首次发布需提交审核",
      });
    }

    kb.publishStatus = targetStatus;
    kb.isPublished = targetStatus === PublishStatus.PUBLISHED;
    await em.flush();

    return {
      status: "success",
      message: targetStatus === PublishStatus.PUBLISHED ? "已重新发布" : "已下架",
      publishStatus: targetStatus,
    };
  });
