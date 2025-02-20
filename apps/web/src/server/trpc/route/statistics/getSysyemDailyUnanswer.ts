import { EntityManager } from "@mikro-orm/core";
import { TRPCError } from "@trpc/server";
import { eachDayOfInterval, format } from "date-fns";
import { UnansweredQuestion } from "src/server/db/entities/noAnswerQuestion";
import { UserConversation } from "src/server/db/entities/userConversations"; // 引入 UserConversation 实体
import { authProcedure } from "src/server/trpc/procedure/base";
import { forkEntityManager } from "src/utils/get-orm";
import { z } from "zod";

// 输入参数：时间范围
const DateRangeInput = z.object({
  startTime: z.string(), // 开始时间
  endTime: z.string(), // 结束时间
});

// 输出模式：每日已回答和未回答的问题数
const DailyQuestionStatisticsOutput = z.array(
  z.object({
    date: z.string(), // 日期
    answeredCount: z.number(), // 当天已回答的问题数
    unansweredCount: z.number(), // 当天未回答的问题数
    totalCount: z.number(), // 当天问题总数（已回答 + 未回答）
  }),
);

// 创建查询每日已回答和未回答问题的路由
export const getDailyAnsweredUnansweredCount = authProcedure
  .meta({
    openapi: {
      method: "GET",
      path: "/statistics/daily-answered-unanswered-count",
      tags: ["statistics"],
      summary: "统计每日已回答和未回答问题的数量",
    },
  })
  .input(DateRangeInput)
  .output(DailyQuestionStatisticsOutput)
  .query(async ({ input }) => {
    const em: EntityManager = await forkEntityManager();
    const { startTime, endTime } = input;

    const startDate = new Date(startTime);
    const endDate = new Date(endTime);

    // 获取时间段内的所有天数
    const daysInRange = eachDayOfInterval({
      start: startDate,
      end: endDate,
    });

    try {
      // 查询该时间段内的所有用户对话记录
      const conversations = await em.find(UserConversation, {
        createTime: { $gte: startDate, $lte: endDate },
      });

      const unanswereds = await em.find(UnansweredQuestion, {
        createdAt: { $gte: startDate, $lte: endDate },
      });

      // 生成每日已回答和未回答问题的统计数据
      const dailyStatistics = daysInRange.map((date) => {
        const formattedDate = format(date, "yyyy-MM-dd");

        // 筛选出当天的所有问题
        const conversationsForDate = conversations.filter(
          (conversation) =>
            conversation.createTime &&
            format(conversation.createTime, "yyyy-MM-dd") === formattedDate,
        );

        const unansweredsForDate = unanswereds.filter(
          (unanswered) =>
            unanswered.createdAt &&
            format(unanswered.createdAt, "yyyy-MM-dd") === formattedDate,
        );

        // 计算已回答和未回答问题数
        const answeredCount = conversationsForDate.filter(
          (conversation) => conversation.answer && conversation.answer.trim() !== "",
        ).length;
        const unansweredCount = unansweredsForDate.length;
        const totalCount = answeredCount + unansweredCount;

        return {
          date: formattedDate,
          answeredCount,
          unansweredCount,
          totalCount,
        };
      });

      return dailyStatistics;
    } catch (error) {
      console.error("获取每日已回答 & 未回答问题统计失败:", error);
      throw new TRPCError({
        code: "INTERNAL_SERVER_ERROR",
        message: "查询每日问题统计时发生错误",
      });
    } finally {
      em.clear(); // 清除 EntityManager 缓存
    }
  });
