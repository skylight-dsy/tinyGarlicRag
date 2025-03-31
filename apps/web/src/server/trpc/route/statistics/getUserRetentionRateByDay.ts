import { EntityManager } from "@mikro-orm/core";
import { TRPCError } from "@trpc/server";
import { User } from "src/server/db/entities/user";
import { authProcedure } from "src/server/trpc/procedure/base";
import dayjs, { eachDayOfInterval, tz } from "src/utils/dayjs";
import { forkEntityManager } from "src/utils/getOrm";
import { z } from "zod";

// 输入模式，接受开始时间和结束时间
const DateRangeInput = z.object({
  startTime: z.string(), // 开始时间
  endTime: z.string(), // 结束时间
});

// 输出模式，返回按天计算的用户留存率
const DailyRetentionRateOutput = z.object({
  data: z.array(
    z.object({
      date: z.string(), // 日期
      value: z.number(), // 留存率
    }),
  ),
});

export const getDailyUserRetentionRate = authProcedure
  .meta({
    openapi: {
      method: "GET",
      path: "/statistics/daily-user-retention-rate",
      tags: ["statistics"],
      summary: "按天获取用户留存率",
    },
  })
  .input(DateRangeInput)
  .output(DailyRetentionRateOutput)
  .query(async ({ input, ctx: { user } }) => {
    const em: EntityManager = await forkEntityManager();

    if (!user) {
      throw new TRPCError({ code: "UNAUTHORIZED", message: "用户未认证" });
    }

    if (user.role !== "ADMIN") {
      throw new TRPCError({ code: "FORBIDDEN", message: "无权限访问该资源" });
    }

    const { startTime, endTime } = input;

    const startDate = new Date(startTime);
    const endDate = new Date(endTime);

    try {
      // 获取所有未删除的用户数量
      const totalUsersCount = await em.count(User, { delete: false });

      // 如果没有用户，则直接返回空数据
      if (totalUsersCount === 0) {
        return { data: []};
      }

      // 1. 使用数据库端的分组聚合来计算每一天的独立操作员数量
      const result = await em.getConnection().execute(
        `
          SELECT 
            DATE(CONVERT_TZ(ol.timestamp, '+00:00', '+08:00')) AS date, 
            COUNT(DISTINCT ol.user_id) AS uniqueOperatorsCount
          FROM operation_log ol
          WHERE ol.timestamp >= ? AND ol.timestamp <= ?
          GROUP BY DATE(CONVERT_TZ(ol.timestamp, '+00:00', '+08:00'))
          ORDER BY DATE(CONVERT_TZ(ol.timestamp, '+00:00', '+08:00'))
        `,
        [startDate, endDate],
      );

      const uniqueOperatorsCountMap: Record<string, number> = {};
      for (const row of result) {
        uniqueOperatorsCountMap[row.date] = row.uniqueOperatorsCount;
      }

      // 获取时间段内的每一天
      const daysInRange = eachDayOfInterval({
        start: startDate,
        end: endDate,
      });
      const retentionData = daysInRange.map((formattedDate) => {
        const retentionRate = uniqueOperatorsCountMap[formattedDate] || 0 / totalUsersCount;
       
        return {
          date: formattedDate,
          value: retentionRate,
        };
      });

      return { data: retentionData };
    } catch (error) {
      console.error(error);
      throw new TRPCError({
        code: "INTERNAL_SERVER_ERROR",
        message: "查询每日用户留存率时发生错误",
      });
    } finally {
      em.clear(); // 清除 EntityManager 缓存
    }
  });
