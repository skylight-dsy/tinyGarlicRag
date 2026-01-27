import { EntityManager } from "@mikro-orm/core";
import { TRPCError } from "@trpc/server";
import { authProcedure } from "src/server/trpc/procedure/base";
import { forkEntityManager } from "src/utils/getOrm";
import { z } from "zod";

const DateRangeInput = z.object({
  startTime: z.string(),
  endTime: z.string(),
});

export const getTopOperationsByCount = authProcedure
  .meta({
    openapi: {
      method: "GET",
      path: "/statistics/top-operations-count",
      tags: ["statistics"],
      summary: "查询操作次数最多的前十个操作（排除用户登录、用户注册）",
    },
  })
  .input(DateRangeInput)
  .output(
    z.array(
      z.object({
        operationName: z.string(),
        count: z.number(),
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
      const startDate = new Date(startTime);
      const endDate = new Date(endTime);

      // 使用 CONVERT_TZ 确保时区一致性，排除登录和注册操作
      const result = await em.getConnection().execute(
        `
        SELECT ol.path as operationName, COUNT(ol.id) as count
        FROM operation_log ol
        WHERE ol.timestamp >= ?
          AND ol.timestamp <= ?
          AND ol.path NOT IN ('用户登录', '用户注册')
        GROUP BY ol.path
        ORDER BY count DESC
        LIMIT 10;
        `,
        [startDate, endDate],
      );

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
