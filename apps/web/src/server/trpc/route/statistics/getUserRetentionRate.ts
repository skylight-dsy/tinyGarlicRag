import { EntityManager } from "@mikro-orm/core";
import { TRPCError } from "@trpc/server";
import { OperationLog } from "src/server/db/entities/operationLog";
import { User } from "src/server/db/entities/user";
import { authProcedure } from "src/server/trpc/procedure/base";
import { forkEntityManager } from "src/utils/getOrm";
import { z } from "zod";

// 输入模式，接受开始时间和结束时间
const DateRangeInput = z.object({
  startTime: z.string(), // 开始时间
  endTime: z.string(), // 结束时间
});

// 输出模式，返回用户留存率
const RetentionRateOutput = z.object({
  retentionRate: z.number(), // 留存率
});

export const getUserRetentionRate = authProcedure
  .meta({
    openapi: {
      method: "GET",
      path: "/statistics/user-retention-rate",
      tags: ["statistics"],
      summary: "按时间段获取用户留存率",
    },
  })
  .input(DateRangeInput)
  .output(RetentionRateOutput)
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

    try {
      // 查询时间段内的操作日志，并获取未删除的，独立操作员的数量
      const operationLogs = await em.find(OperationLog, {
        timestamp: { $gte: startDate, $lte: endDate },
        operator: { delete: false },
      }, {
        fields: ["operator"],
        populate: ["operator"],
      });

      // 使用 Set 存储独立的操作员 ID
      const uniqueOperatorIds = new Set(operationLogs.map((log) => log.operator?.id));
      const uniqueOperatorsCount = uniqueOperatorIds.size;

      // 获取系统中所有未删除的用户数量
      const totalUsersCount = await em.count(User, { delete: false });

      // 计算留存率
      const retentionRate = totalUsersCount > 0 ? uniqueOperatorsCount / totalUsersCount : 0;

      return {
        retentionRate,
      };
    } catch (error) {
      throw new TRPCError({
        code: "INTERNAL_SERVER_ERROR",
        message: "查询用户留存率时发生错误",
      });
    } finally {
      em.clear(); // 清除 EntityManager 缓存
    }
  });
