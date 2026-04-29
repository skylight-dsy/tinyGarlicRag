import { EntityManager } from "@mikro-orm/core";
import { TRPCError } from "@trpc/server";
import { KnowledgeBase } from "src/server/db/entities/knowledgeBase";
import { authProcedure } from "src/server/trpc/procedure/base";
import { forkEntityManager } from "src/utils/getOrm";
import { z } from "zod";

// 获取智慧报告知识库ID
export const getReportKnowledgeBaseId = authProcedure
  .meta({
    openapi: {
      method: "GET",
      path: "/knowledge-base/get-report",
      tags: ["knowledge-base"],
      summary: "获取智慧报告智能体ID",
    },
  })
  .output(z.object({ status: z.string(), data: z.number() }))
  .query(async (_) => {
    const em: EntityManager = await forkEntityManager();

    // 查找名为 "智慧报告" 的知识库
    const reportKB = await em.findOne(KnowledgeBase, { name: "智慧报告" });

    if (!reportKB) {
      throw new TRPCError({
        code: "NOT_FOUND",
        message: "智慧报告智能体不存在",
      });
    }

    return {
      status: "success",
      data: reportKB.id,
    };
  });
