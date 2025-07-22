import { EntityManager } from "@mikro-orm/core";
import { TRPCError } from "@trpc/server";
import { UnsatisfactoryAnswer } from "src/server/db/entities/dislikeQuestion";
import { KnowledgeBase } from "src/server/db/entities/knowledgeBase"; // 引入 KnowledgeBase 实体
import { SatisfactoryQuestion } from "src/server/db/entities/satisfactoryQuestion";
import { forkEntityManager } from "src/utils/getOrm";
import { z } from "zod";

import { libraryAdminAuthProcedure } from "../../procedure/base";

export const getFeedbackCount = libraryAdminAuthProcedure
  .meta({
    openapi: {
      method: "GET",
      path: "/feedback-count/get",
      tags: ["feedback-count"],
      summary: "获取指定智能体的用户反馈数据量",
    },
  })
  .input(
    z.object({
      knowledgeBaseName: z.string(), // 智能体名称
    }),
  )
  .query(async ({ input }) => {
    const em: EntityManager = await forkEntityManager();

    // 根据智能体名称查找对应的 KnowledgeBase 实体
    const knowledgeBase = await em.findOne(KnowledgeBase, { name: input.knowledgeBaseName });
    if (!knowledgeBase) {
      throw new TRPCError({ code: "NOT_FOUND", message: "智能体未找到" });
    }

    const [satisfactoryCount, unsatisfactoryCount] = await Promise.all([
      em.count(SatisfactoryQuestion, { knowledgeBase }),
      em.count(UnsatisfactoryAnswer, { knowledgeBase }),
    ]);

    const totalCount = satisfactoryCount + unsatisfactoryCount;

    return {
      status: "success",
      data: {
        totalCount,
        satisfactoryCount,
        unsatisfactoryCount,
      },
    };
  });
