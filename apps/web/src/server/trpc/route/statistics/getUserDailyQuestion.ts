import { EntityManager } from "@mikro-orm/core";
import { TRPCError } from "@trpc/server";
import { UserConversations } from "src/server/db/entities/userConversations"; // 引入 UserConversations 实体
import { authProcedure } from "src/server/trpc/procedure/base";
import dayjs, { eachDayOfInterval } from "src/utils/dayjs";
import { forkEntityManager } from "src/utils/getOrm";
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
  .query(async ({ input, ctx: { user } }) => {
    const em: EntityManager = await forkEntityManager();
    const { startTime, endTime } = input;
    if (!user) {
      throw new TRPCError({ code: "UNAUTHORIZED", message: "用户未认证" });
    }
    if (user.role !== "ADMIN") {
      throw new TRPCError({ code: "FORBIDDEN", message: "无权限访问该资源" });
    }
    const startDate = new Date(startTime);
    const endDate = new Date(endTime);

    // 获取时间段内的每一天
    const daysInRange = eachDayOfInterval({
      start: startDate,
      end: endDate,
    });

    try {
      // 查询在指定时间段内的所有用户对话记录
      const conversations = await em.find(UserConversations, {
        createTime: { $gte: startDate, $lte: endDate },
      });

      // 生成每日的提问次数统计
      const dailyQuestionsCount = daysInRange.map((formattedDate) => {

        // 筛选出当天的提问记录
        const conversationsForDate = conversations.filter(
          (conversation) =>
            conversation.createTime && // 检查 createTime 不为 undefined
            dayjs(conversation.createTime).format("YYYY-MM-DD") === formattedDate,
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
