import { EntityManager } from "@mikro-orm/core";
import { TRPCError } from "@trpc/server";
import { authProcedure } from "src/server/trpc/procedure/base";
import { forkEntityManager } from "src/utils/getOrm";
import { z } from "zod";

// 输入模式，接受开始时间和结束时间
const DateRangeInput = z.object({
  startTime: z.string(), // 开始时间
  endTime: z.string(), // 结束时间
});

// 创建查询操作次数最多的前十个操作的路由
export const getTopOperationsByCount = authProcedure
  .meta({
    openapi: {
      method: "GET",
      path: "/statistics/top-operations-count",
      tags: ["statistics"],
      summary: "查询操作次数最多的前十个操作",
    },
  })
  .input(DateRangeInput)
  .output(
    z.array(
      z.object({
        operationName: z.string(), // 操作名
        count: z.number(), // 操作次数
      }),
    ),
  )
  .query(async ({ input, ctx: { user } }) => {
    const em: EntityManager = await forkEntityManager();
    const { startTime, endTime } = input;
    if (!user) {
      throw new TRPCError({ code: "UNAUTHORIZED", message: "用户未认证" });
    }
    if (user.role !== "ADMIN") {
      throw new TRPCError({ code: "FORBIDDEN", message: "无权限访问该资源" });
    }
    try {
      // 使用原生 SQL 查询获取指定时间范围内操作次数最多的前 10 个操作
      const result = await em.getConnection().execute(
        `
        SELECT ol.path as operationName, COUNT(ol.id) as count
        FROM operation_log ol
        WHERE ol.timestamp BETWEEN ? AND ?
        GROUP BY ol.path
        ORDER BY count DESC
        LIMIT 10;
      `,
        [new Date(startTime), new Date(endTime)], // 使用时间参数过滤
      );

      // 格式化结果返回
      return result.map((row: any) => ({
        operationName: row.operationName,
        count: parseInt(row.count, 10),
      }));
    } catch (error) {
      console.error(error);
      throw new TRPCError({
        code: "INTERNAL_SERVER_ERROR",
        message: "查询操作次数最多的操作时发生错误",
      });
    } finally {
      em.clear();
    }
  });
