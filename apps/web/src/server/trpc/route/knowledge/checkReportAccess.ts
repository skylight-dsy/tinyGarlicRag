// server/trpc/routers/knowledgeBase.ts
import { EntityManager } from "@mikro-orm/core";
import { KnowledgeBase } from "src/server/db/entities/knowledgeBase";
import { KnowledgeBaseUserRelation } from "src/server/db/entities/knowledgeBaseUserRelation";
import { authProcedure } from "src/server/trpc/procedure/base";
import { forkEntityManager } from "src/utils/getOrm";
import { z } from "zod";

const REPORT_KNOWLEDGE_BASE_NAME = "智慧报告";

export const checkReportAccess = authProcedure
  .meta({
    openapi: {
      method: "GET",
      path: "/knowledge-base/check-report-access",
      tags: ["knowledge-base"],
      summary: "检查用户是否有权限访问智慧报告智能体",
    },
  })
  .output(z.object({ hasAccess: z.boolean() }))
  .query(async ({ ctx: { user } }) => {
    const em: EntityManager = await forkEntityManager();

    try {
      // 1. 先通过 name 查找智慧报告智能体
      const reportKB = await em.findOne(
        KnowledgeBase,
        { name: REPORT_KNOWLEDGE_BASE_NAME },
      );

      // 如果智慧报告智能体不存在，返回 false
      if (!reportKB) {
        return { hasAccess: false };
      }

      // 2. 检查用户是否与智慧报告智能体有关系记录（被授予权限）
      const userRelation = await em.findOne(
        KnowledgeBaseUserRelation,
        {
          user: user.id,
          knowledgeBase: reportKB.id,
        },
      );

      if (userRelation) {
        return { hasAccess: true };
      }

      // 3. 检查智慧报告智能体是否是公开的
      if (reportKB.isPublished && reportKB.permission === "public") {
        return { hasAccess: true };
      }

      // 4. 检查用户是否是智慧报告智能体的创建者
      if (reportKB.userId === user.id && reportKB.isPublished) {
        return { hasAccess: true };
      }

      return { hasAccess: false };
    } catch (error) {
      console.error("检查智慧报告访问权限失败:", error);
      return { hasAccess: false };
    }
  });
