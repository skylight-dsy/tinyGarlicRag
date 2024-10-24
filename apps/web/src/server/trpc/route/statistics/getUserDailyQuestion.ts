import { EntityManager } from "@mikro-orm/core";
import { TRPCError } from "@trpc/server";
import { eachDayOfInterval, format } from "date-fns";
import { UserConversation } from "src/server/db/entities/userConversations"; // 引入 UserConversation 实体
import { authProcedure } from "src/server/trpc/procedure/base";
import { forkEntityManager } from "src/utils/get-orm";
import { z } from "zod";

// 输入模式，接受开始时间和结束时间
const DateRangeInput = z.object({
  // 开始时间
  startTime: z.string(),
  // 结束时间
  endTime: z.string(),
});

// 输出模式，返回每天的提问次数
const DailyQuestionsOutput = z.array(
  z.object({
    date: z.string(), // 每一天的日期
    questionCount: z.number(), // 当天的提问次数
  }),
);

// 创建查询用户每日提问次数的路由
export const getDailyUserQuestionsCount = authProcedure
  .meta({
    openapi: {
      method: "GET",
      path: "/statistics/daily-user-questions-count",
      tags: ["statistics"],
      summary: "按天获取用户提问次数统计",
    },
  })
  .input(DateRangeInput)
  .output(DailyQuestionsOutput)
  .query(async ({ input }) => {
    const em: EntityManager = await forkEntityManager();
    const { startTime, endTime } = input;

    const startDate = new Date(startTime);
    const endDate = new Date(endTime);

    // 获取时间段内的每一天
    const daysInRange = eachDayOfInterval({
      start: startDate,
      end: endDate,
    });

    try {
      // 查询在指定时间段内的所有用户对话记录
      const conversations = await em.find(UserConversation, {
        createTime: { $gte: startDate, $lte: endDate },
      });

      // 生成每日的提问次数统计
      const dailyQuestionsCount = daysInRange.map((date) => {
        const formattedDate = format(date, "yyyy-MM-dd");

        // 筛选出当天的提问记录
        const conversationsForDate = conversations.filter(
          (conversation) =>
            conversation.createTime && // 检查 createTime 不为 undefined
            format(conversation.createTime, "yyyy-MM-dd") === formattedDate,
        );

        // 返回当天的提问数量
        return {
          date: formattedDate,
          questionCount: conversationsForDate.length, // 当天的提问次数
        };
      });

      return dailyQuestionsCount;
    } catch (error) {
      console.error(error);
      throw new TRPCError({
        code: "INTERNAL_SERVER_ERROR",
        message: "查询每日提问次数时发生错误",
      });
    } finally {
      em.clear(); // 清除 EntityManager 缓存
    }
  });
