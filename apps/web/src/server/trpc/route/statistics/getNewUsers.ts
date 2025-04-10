import { EntityManager } from "@mikro-orm/core";
import { TRPCError } from "@trpc/server";
import { User } from "src/server/db/entities/user";
import { authProcedure } from "src/server/trpc/procedure/base";
import dayjs, { eachDayOfInterval } from "src/utils/dayjs";
import { forkEntityManager } from "src/utils/getOrm";
import { z } from "zod";

// 定义输入模式，用于指定查询的时间范围
export const DateRangeInput = z.object({
  startTime: z.string(), // 开始时间，必填
  endTime: z.string(), // 结束时间，必填
});

// 创建查询新增用户数的 tRPC 函数
export const getNewUsersCountByDay = authProcedure
  .meta({
    openapi: {
      method: "GET",
      path: "/statistics/new-count-by-day",
      tags: ["statistics"],
      summary: "按天获取一段时间内新增用户数",
    },
  })
  .input(DateRangeInput) // 接受时间段作为输入
  .output(
    z.array(
      z.object({
        date: z.string(),
        value: z.number(),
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
      // 查询在时间范围内的所有新增用户
      const users = await em.find(User, {
        createTime: { $gte: startDate, $lte: endDate },
        delete: false, // 排除被删除的用户
      });

      // 按天统计新增用户数
      const userCountByDay = daysInRange.map((formattedDate) => {
        // 统计当天的新增用户数
        const count = users.filter((user) =>
          dayjs(user.createTime).format("YYYY-MM-DD") === formattedDate,
        ).length;

        return {
          date: formattedDate,
          value: count,
        };
      });


      return userCountByDay;
    } catch (error) {
      throw new TRPCError({
        code: "INTERNAL_SERVER_ERROR",
        message: "查询新增用户数时发生错误",
      });
    }
  });
