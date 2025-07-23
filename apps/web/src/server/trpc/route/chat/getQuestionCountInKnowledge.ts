import { EntityManager } from "@mikro-orm/core";
import { KnowledgeBase } from "src/server/db/entities/knowledgeBase"; // 引入 KnowledgeBase 实体
import { UnansweredQuestion } from "src/server/db/entities/noAnswerQuestion";
import { UserConversations } from "src/server/db/entities/userConversations";
import { forkEntityManager } from "src/utils/getOrm";
import { z } from "zod";

import { libraryAdminAuthProcedure } from "../../procedure/base";

export const getQuestionCountInKnowledge = libraryAdminAuthProcedure
  .meta({
    openapi: {
      method: "GET",
      path: "/question-count/get",
      tags: ["question-count"],
      summary: "获取指定智能体的问题数量",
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
      throw new Error("KnowledgeBase not found");
    }

    const unansweredCount = await em.count(UnansweredQuestion, { knowledgeBase });
    const unansweredProcessedCount = await em.count(UnansweredQuestion, { knowledgeBase, isProcessed: true });
    const answeredCount = await em.count(UserConversations, { knowledgeBase });
    const answeredProcessedCount = await em.count(UserConversations, { knowledgeBase, isProcessed: true });

    const totalCount = unansweredCount + answeredCount;
    const totalProcessedCount = unansweredProcessedCount + answeredProcessedCount;

    return {
      status: "success",
      data: {
        totalCount,
        unansweredCount,
        totalProcessedCount,
      },
    };
  });
