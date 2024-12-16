import { EntityManager } from "@mikro-orm/core";
import dayjs from "dayjs";
import { KnowledgeBase } from "src/server/db/entities/knowledgeBase";
import { UnansweredQuestion } from "src/server/db/entities/noAnswerQuestion";
import { UserConversation } from "src/server/db/entities/userConversations";
import { authProcedure } from "src/server/trpc/procedure/base";
import { forkEntityManager } from "src/utils/get-orm";
import { z } from "zod";

export const getKnowledgeBaseStatistics = authProcedure
  .meta({
    openapi: {
      method: "GET",
      path: "/knowledge-base/stats",
      tags: ["knowledge-base"],
      summary: "获取知识库在指定时间段内的问答统计数据",
    },
  })
  .input(
    z.object({
      knowledgeBaseName: z.string(), // 知识库名称
      startDate: z.string(), // 开始时间 (ISO 格式)
      endDate: z.string(), // 结束时间 (ISO 格式)
    }),
  )
  .query(async ({ input }) => {
    const em: EntityManager = await forkEntityManager();
    const startDate = new Date(input.startDate);
    const endDate = new Date(input.endDate);

    // 获取对应的知识库ID
    const knowledgeBase = await em.findOne(KnowledgeBase, {
      name: input.knowledgeBaseName,
    });

    if (!knowledgeBase) {
      throw new Error("知识库未找到");
    }

    const knowledgeBaseID = knowledgeBase.id; // 获取知识库ID

    // 查询 UserConversation 表中已回答和未回答的问题数
    const conversations = await em.find(UserConversation, {
      knowledgeBaseName: input.knowledgeBaseName,
      knowledgeBaseID:knowledgeBaseID,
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

    // 查询 UnansweredQuestion 表中的未回答问题数
    const unansweredQuestions = await em.find(UnansweredQuestion, {
      knowledgeBase: input.knowledgeBaseName,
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
