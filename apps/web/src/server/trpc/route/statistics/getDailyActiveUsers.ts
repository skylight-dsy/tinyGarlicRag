import { EntityManager } from "@mikro-orm/core";
import { TRPCError } from "@trpc/server";
import { OperationLog } from "src/server/db/entities/operationLog";
import { authProcedure } from "src/server/trpc/procedure/base";
import dayjs, { eachDayOfInterval } from "src/utils/dayjs";
import { forkEntityManager } from "src/utils/getOrm";
import { z } from "zod";

// 定义输入模式，用于指定查询的时间范围
export const DateRangeInput = z.object({
  // 开始时间，必填
  startTime: z.string(),
  // 结束时间，必填
  endTime: z.string(),
});

// 创建查询活跃用户数的 tRPC 函数
export const getActiveUsersCountByDay = authProcedure
  .meta({
    openapi: {
      method: "GET",
      path: "/statistics/active-users-count-by-day",
      tags: ["statistics"],
      summary: "按天获取一段时间内的活跃用户数",
    },
  })
  .input(DateRangeInput) // 接受时间段作为输入
  .output(
    z.array(
      z.object({
        date: z.string(), // 每一天的日期
        value: z.number(), // 每天的活跃用户数
      }),
    ),
  )
  .query(async ({ input, ctx: { user } }) => {
    const em: EntityManager = await forkEntityManager();
    const { startTime, endTime } = input;

    // 检查用户是否具备管理员权限
    if (user?.role !== "ADMIN") {
      throw new TRPCError({ code: "FORBIDDEN", message: "没有权限访问该资源" });
    }

    const startDate = new Date(startTime);
    const endDate = new Date(endTime);

    // 获取时间段内的每一天
    const daysInRange = eachDayOfInterval({
      start: startDate,
      end: endDate,
    });

    try {
      // 查询在时间范围内的操作日志，提取相关的用户
      const logs = await em.find(OperationLog, {
        timestamp: { $gte: startDate, $lte: endDate },
      });

      // 按天统计活跃用户数
      const activeUserCountByDay = daysInRange.map((formattedDate) => {

        // 筛选当天的操作日志
        const logsForDate = logs.filter(
          (log) => dayjs(log.timestamp).format("YYYY-MM-DD") === formattedDate,
        );

        // 提取当天的唯一活跃用户数（去重）
        const uniqueUsersForDate = new Set(
          logsForDate
            .filter((log) => log.operator !== null)
            .map((log) => log?.operator?.id),
        );

        return {
          date: formattedDate,
          value: uniqueUsersForDate.size, // 当天的活跃用户数
        };
      });

      return activeUserCountByDay;
    } catch (error) {
      throw new TRPCError({
        code: "INTERNAL_SERVER_ERROR",
        message: "查询活跃用户数时发生错误",
      });
    } finally {
      em.clear();
    }
  });
