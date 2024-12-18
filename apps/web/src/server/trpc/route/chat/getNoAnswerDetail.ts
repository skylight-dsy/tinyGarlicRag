import { EntityManager } from "@mikro-orm/core";
import { KnowledgeBase } from "src/server/db/entities/knowledgeBase"; // 引入 KnowledgeBase 实体
import { UnansweredQuestion } from "src/server/db/entities/noAnswerQuestion";
import { authProcedure } from "src/server/trpc/procedure/base";
import { forkEntityManager } from "src/utils/get-orm";
import { z } from "zod";

export const getUnansweredQuestions = authProcedure
  .meta({
    openapi: {
      method: "GET",
      path: "/unanswered-questions",
      tags: ["unanswered-question"],
      summary: "获取指定知识库的未回答问题，按处理状态排序",
    },
  })
  .input(
    z.object({
      knowledgeBase: z.string(), // 知识库名称
      page: z.number().min(1).default(1), // 页码，默认为1
      pageSize: z.number().min(1).max(100).default(10), // 每页数量，默认为10
    }),
  )
  .query(async ({ input }) => {
    const em: EntityManager = await forkEntityManager();

    // 根据知识库名称查找对应的 KnowledgeBase 实体
    const knowledgeBase = await em.findOne(KnowledgeBase, { name: input.knowledgeBase });
    if (!knowledgeBase) {
      throw new Error("KnowledgeBase not found");
    }

    // 计算分页偏移量
    const offset = (input.page - 1) * input.pageSize;

    // 查询指定知识库的未回答问题，按 isProcessed 排序
    const [unansweredQuestions, totalCount] = await em.findAndCount(
      UnansweredQuestion,
      { knowledgeBase: knowledgeBase.id }, // 使用 KnowledgeBase 的 id 进行查询
      {
        orderBy: { isProcessed: "ASC", createdAt: "DESC" }, // 未处理的排前面，按创建时间降序排列
        offset,
        limit: input.pageSize,
      },
    );

    return {
      status: "success",
      data: unansweredQuestions,
      pagination: {
        total: totalCount,
        page: input.page,
        pageSize: input.pageSize,
      },
    };
  });
