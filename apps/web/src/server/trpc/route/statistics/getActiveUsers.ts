import { EntityManager } from "@mikro-orm/core";
import { TRPCError } from "@trpc/server";
import { OperationLog } from "src/server/db/entities/operationLog"; // 引入 OperationLog 实体
import { authProcedure } from "src/server/trpc/procedure/base";
import { forkEntityManager } from "src/utils/getOrm";
import { z } from "zod";

// 输入模式：查询开始时间和结束时间
const QueryActiveUsersInput = z.object({
  // 开始日期
  startDate: z.string(),
  // 结束日期
  endDate: z.string(),
});

// 输出模式：返回活跃用户数
const QueryActiveUsersOutput = z.object({
  activeUserCount: z.number(), // 在时间范围内的活跃用户数
  totalActiveUserCount: z.number(), // 不受时间限制的活跃用户总数
});

// 创建查询活跃用户数目的路由器
export const getActiveUsersCount = authProcedure
  .meta({
    openapi: {
      method: "GET",
      path: "/statistics/active-users",
      tags: ["statistics"],
      summary: "查询一段时间内的活跃用户数和总活跃用户数",
    },
  })
  .input(QueryActiveUsersInput)
  .output(QueryActiveUsersOutput)
  .query(async ({ input, ctx: { user } }) => {
    // 检查用户是否具备管理员权限
    if (user?.role !== "ADMIN") {
      throw new TRPCError({ code: "FORBIDDEN", message: "没有权限访问该资源" });
    }

    const em: EntityManager = await forkEntityManager();
    const { startDate, endDate } = input;

    try {
      // 查询指定时间段内的活跃用户数，基于操作日志中的唯一 user_id
      const activeUserLogs = await em.find(OperationLog, {
        timestamp: { $gte: new Date(startDate), $lte: new Date(endDate) },
      });

      const activeUserIds = Array.from(
        new Set(activeUserLogs.filter((log) => log.operator !== null).map((log) => log?.operator?.id)),
      );

      // 查询不受时间限制的活跃用户总数，基于所有操作日志中的唯一 user_id
      const totalUserLogs = await em.find(OperationLog, {});
      const totalUserIds = Array.from(
        new Set(totalUserLogs.filter((log) => log.operator !== null).map((log) => log?.operator?.id)),
      );

      // 返回活跃用户数
      return {
        activeUserCount: activeUserIds.length,
        totalActiveUserCount: totalUserIds.length,
      };
    } catch (error) {
      console.error("Error occurred while querying active users:", error);
      throw new TRPCError({
        code: "INTERNAL_SERVER_ERROR",
        message: "查询活跃用户时发生错误",
      });
    }
  });
