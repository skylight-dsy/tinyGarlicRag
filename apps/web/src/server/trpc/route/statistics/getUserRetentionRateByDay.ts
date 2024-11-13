import { EntityManager } from "@mikro-orm/core";
import { TRPCError } from "@trpc/server";
import { OperationLog } from "src/server/db/entities/operationLog";
import { User } from "src/server/db/entities/user";
import { authProcedure } from "src/server/trpc/procedure/base";
import { forkEntityManager } from "src/utils/get-orm";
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
  .query(async ({ input }) => {
    const em: EntityManager = await forkEntityManager();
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

      const retentionData: { date: string; value: number }[] = []; // 显式定义数组的类型
      let currentDate = new Date(startDate);

      while (currentDate <= endDate) {
        const nextDate = new Date(currentDate);
        nextDate.setDate(currentDate.getDate() + 1);

        // 查询当前日期的操作日志，获取独立操作员数量
        const operationLogs = await em.find(OperationLog, {
          timestamp: { $gte: currentDate, $lt: nextDate },
        }, { fields: ["operator"]});

        // 使用 Set 存储独立的操作员 ID
        const uniqueOperatorIds = new Set(operationLogs.map((log) => log.operator.id));
        const uniqueOperatorsCount = uniqueOperatorIds.size;

        // 计算留存率
        const retentionRate = uniqueOperatorsCount / totalUsersCount;

        // 将结果添加到数组
        retentionData.push({
          date: currentDate.toISOString().split("T")[0], // 格式化为 YYYY-MM-DD
          value: retentionRate,
        });

        // 更新当前日期
        currentDate = nextDate;
      }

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
