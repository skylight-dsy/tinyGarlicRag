import { EntityManager } from "@mikro-orm/core";
import dayjs from "dayjs";
import { KnowledgeBase } from "src/server/db/entities/knowledgeBase"; // 引入 KnowledgeBase 实体
import { UnansweredQuestion } from "src/server/db/entities/noAnswerQuestion";
import { libraryAdminAuthProcedure } from "src/server/trpc/procedure/base";
import { forkEntityManager } from "src/utils/getOrm";
import { z } from "zod";

export const getUnansweredQuestionsInRange = libraryAdminAuthProcedure
  .meta({
    openapi: {
      method: "GET",
      path: "/unanswered-questions/get",
      tags: ["unanswered-question"],
      summary: "获取指定时间段内的未回答问题数量",
    },
  })
  .input(
    z.object({
      knowledgeBaseName: z.string(), // 智能体名称
      startDate: z.string(), // 开始时间 (ISO 格式)
      endDate: z.string(), // 结束时间 (ISO 格式)
    }),
  )
  .query(async ({ input }) => {
    const em: EntityManager = await forkEntityManager();

    // 根据智能体名称查询出对应的 KnowledgeBase 实体
    const knowledgeBase = await em.findOne(KnowledgeBase, { name: input.knowledgeBaseName });
    if (!knowledgeBase) {
      throw new Error("智能体未找到");
    }

    // 查询指定时间段内的未回答问题
    const unansweredQuestions = await em.find(UnansweredQuestion, {
      knowledgeBase: knowledgeBase, // 使用实体作为查询条件
      createdAt: {
        $gte: new Date(input.startDate),
        $lte: new Date(input.endDate),
      },
    });

    // 按日期统计未回答问题的数量
    const dateCountMap: Record<string, number> = {};

    unansweredQuestions.forEach((entry) => {
      const date = dayjs(entry.createdAt).format("YYYY-MM-DD"); // 仅保留日期部分
      if (!dateCountMap[date]) {
        dateCountMap[date] = 0;
      }
      dateCountMap[date]++;
    });

    // 格式化结果为 { date, value } 对象数组
    const result = Object.entries(dateCountMap).map(([date, count]) => ({
      date,
      value: count,
    }));

    return {
      status: "success",
      data: result,
    };
  });
