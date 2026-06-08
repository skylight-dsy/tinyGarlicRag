// 5.7：系统管理员在审核详情页内联编辑「after 列」，写入 editedAfterSnapshot。
// 通过时以 editedAfterSnapshot ?? afterSnapshot 为准。
import { EntityManager } from "@mikro-orm/core";
import { TRPCError } from "@trpc/server";
import { AuditStatus, KnowledgeBaseAudit } from "src/server/db/entities/KnowledgeBaseAudit";
import { adminAuthProcedure } from "src/server/trpc/procedure/base";
import { AuditSnapshot, serializeSnapshot } from "src/server/utils/auditFields";
import { forkEntityManager } from "src/utils/getOrm";
import { z } from "zod";

export const SaveAuditInlineEditInput = z.object({
  id: z.number(),
  snapshot: z.object({
    name: z.string().optional(),
    description: z.string().optional(),
    permission: z.string().optional(),
    coverImage: z.string().optional(),
    systemPrompt: z.string().optional(),
    prologue: z.string().optional(),
    emptyResponse: z.string().optional(),
    prompt: z.string().optional(),
  }),
});

export const saveAuditInlineEdit = adminAuthProcedure
  .meta({
    openapi: {
      method: "POST",
      path: "/knowledgeAudit/inline-edit",
      tags: ["knowledgeAudit"],
      summary: "管理员通过前内联编辑提交内容",
    },
  })
  .input(SaveAuditInlineEditInput)
  .output(z.object({ status: z.string(), message: z.string() }))
  .mutation(async ({ input }) => {
    const em: EntityManager = await forkEntityManager();

    const audit = await em.findOne(KnowledgeBaseAudit, { id: input.id });
    if (!audit) {
      throw new TRPCError({ code: "NOT_FOUND", message: "审核记录未找到" });
    }
    if (audit.status !== AuditStatus.PENDING) {
      throw new TRPCError({ code: "BAD_REQUEST", message: "仅待处理审核可内联编辑" });
    }

    audit.editedAfterSnapshot = serializeSnapshot(input.snapshot as AuditSnapshot);
    await em.flush();

    return { status: "success", message: "内联编辑已保存，通过后将以编辑后内容生效" };
  });
