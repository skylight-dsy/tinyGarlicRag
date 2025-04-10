import { EntityManager } from "@mikro-orm/core";
import dayjs from "dayjs";
import { KnowledgeBase } from "src/server/db/entities/knowledgeBase";
import { UnansweredQuestion } from "src/server/db/entities/noAnswerQuestion";
import { UserConversations } from "src/server/db/entities/userConversations";
import { libraryAdminAuthProcedure } from "src/server/trpc/procedure/base";
import { forkEntityManager } from "src/utils/getOrm";
import { z } from "zod";

export const getKnowledgeBaseStatistics = libraryAdminAuthProcedure
  .meta({
    openapi: {
      method: "GET",
      path: "/knowledge-base/stats",
      tags: ["knowledge-base"],
      summary: "获取智能体在指定时间段内的问答统计数据",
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
    const startDate = new Date(input.startDate);
    const endDate = new Date(input.endDate);

    // 根据 knowledgeBaseName 查找 KnowledgeBase 实体
    const knowledgeBase = await em.findOne(KnowledgeBase, {
      name: input.knowledgeBaseName,
    });

    if (!knowledgeBase) {
      throw new Error("智能体未找到");
    }

    // 查询 UserConversations 表中的数据
    const conversations = await em.find(UserConversations, {
      knowledgeBase, // 使用关联实体
      createTime: { $gte: startDate, $lte: endDate },
    });

    // 按日期分组并统计
    const statsMap: Record<string, { total: number; answered: number; unanswered: number }> = {};

    for (const conversation of conversations) {
      const date = dayjs(conversation.createTime).format("MM-DD");
      if (!statsMap[date]) {
        statsMap[date] = { total: 0, answered: 0, unanswered: 0 };
      }

      statsMap[date].total += 1;
      if (conversation.answer) {
        statsMap[date].answered += 1;
      } else {
        statsMap[date].unanswered += 1;
      }
    }

    // 查询 UnansweredQuestion 表中的数据
    const unansweredQuestions = await em.find(UnansweredQuestion, {
      knowledgeBase, // 使用关联实体
      createdAt: { $gte: startDate, $lte: endDate },
    });

    for (const question of unansweredQuestions) {
      const date = dayjs(question.createdAt).format("MM-DD");
      if (!statsMap[date]) {
        statsMap[date] = { total: 0, answered: 0, unanswered: 0 };
      }

      statsMap[date].total += 1;
      statsMap[date].unanswered += 1;
    }

    // 将统计结果转换为数组格式
    const result = Object.entries(statsMap).map(([date, { total, answered, unanswered }]) => ({
      date,
      total,
      answered,
      unanswered,
    }));

    return {
      status: "success",
      data: result,
    };
  });
