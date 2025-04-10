import { EntityManager } from "@mikro-orm/core";
import { TRPCError } from "@trpc/server";
import { authProcedure } from "src/server/trpc/procedure/base";
import { forkEntityManager } from "src/utils/getOrm";
import { z } from "zod";

// 输入模式，接受开始时间和结束时间
const DateRangeInput = z.object({
  // 开始时间
  startTime: z.string(),
  // 结束时间
  endTime: z.string(),
});

// 创建查询提问数最多的前十个用户的路由
export const getTopUsersByQuestionsCount = authProcedure
  .meta({
    openapi: {
      method: "GET",
      path: "/statistics/top-users-questions-count",
      tags: ["statistics"],
      summary: "查询提问最多的前十个用户",
    },
  })
  .input(DateRangeInput)
  .output(
    z.array(
      z.object({
        userName: z.string(),
        questionCount: z.number(),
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
      // 使用原生 SQL 查询获取指定时间范围内提问最多的前 10 个用户
      const result = await em.getConnection().execute(`
        SELECT u.id as userId, u.name as userName, COUNT(uc.id) as questionCount
        FROM user_conversations uc
        JOIN user u ON u.id = uc.user_id
        WHERE uc.create_time BETWEEN ? AND ?
        GROUP BY uc.user_id
        ORDER BY questionCount DESC
        LIMIT 10;
      `, [new Date(startTime), new Date(endTime)]); // 使用时间参数过滤

      // 格式化结果返回
      return result.map((row: any) => ({
        userName: row.userName,
        questionCount: parseInt(row.questionCount, 10),
      }));
    } catch (error) {
      console.error(error);
      throw new TRPCError({
        code: "INTERNAL_SERVER_ERROR",
        message: "查询提问数最多的用户时发生错误",
      });
    } finally {
      em.clear();
    }
  });
