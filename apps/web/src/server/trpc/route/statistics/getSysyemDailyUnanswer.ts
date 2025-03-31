import { EntityManager } from "@mikro-orm/core";
import { TRPCError } from "@trpc/server";
import { authProcedure } from "src/server/trpc/procedure/base";
import dayjs, { eachDayOfInterval } from "src/utils/dayjs";
import { forkEntityManager } from "src/utils/getOrm";
import { z } from "zod";

const DateRangeInput = z.object({
  startTime: z.string(), // 传入的 UTC 时间字符串
  endTime: z.string(), // 传入的 UTC 时间字符串
});

const DailyQuestionStatisticsOutput = z.array(
  z.object({
    date: z.string(), // yyyy-MM-dd (东八区)
    answeredCount: z.number(),
    unansweredCount: z.number(),
    totalCount: z.number(),
  }),
);

export const getDailyAnsweredUnansweredCount = authProcedure
  .meta({
    openapi: {
      method: "GET",
      path: "/statistics/daily-answered-unanswered-count",
      tags: ["statistics"],
      summary: "统计每日已回答和未回答问题的数量（使用数据库端分组聚合）",
    },
  })
  .input(DateRangeInput)
  .output(DailyQuestionStatisticsOutput)
  .query(async ({ input, ctx: { user } }) => {
    const em: EntityManager = await forkEntityManager();

    if (!user) {
      throw new TRPCError({ code: "UNAUTHORIZED", message: "用户未认证" });
    }
    if (user.role !== "ADMIN") {
      throw new TRPCError({ code: "FORBIDDEN", message: "无权限访问该资源" });
    }

    const { startTime, endTime } = input;

    // 2. 以“东八区”对齐区间，以确保我们后续遍历天数是指东八区的日历天
    const localStart = dayjs(startTime).toDate();
    const localEnd = dayjs(endTime).toDate();
    console.log("localStart", localStart.toISOString());
    console.log("localEnd", localEnd.toISOString());
    // 3. SQL 查询：统计已回答
    //    仅统计 answer 非空、非 null 的记录
    const answeredSql = `SELECT
        DATE_FORMAT(CONVERT_TZ(create_time, '+00:00', '+08:00'), '%Y-%m-%d') AS day_zh,
        CAST(COUNT(*) AS SIGNED) AS answered_count
      FROM user_conversations
      WHERE create_time >= ? AND create_time <= ?
        AND answer IS NOT NULL
        AND answer <> ''
      GROUP BY day_zh
      ORDER BY day_zh
    `;

    const answeredRows = await em
      .getConnection()
      .execute<{ day_zh: string; answered_count: number }[]>(answeredSql, [
        localStart,
        localEnd,
      ]);

    // 4. SQL 查询：统计未回答
    //    把 unanswered_question 表和 user_conversations 表中 answer 为空/NULL 的数据做 Union 再汇总
    //    “unanswered_question” 表
    //    “user_conversations” 表里 (answer = '' OR answer IS NULL)
    //    注意需要对两张表分别执行 +08:00 转换，然后再做 UNION ALL。
    const unansweredSql = `
      SELECT
        day_zh,
        CAST(SUM(unanswered_count) AS SIGNED) AS unanswered_count
      FROM
      (
        -- 1) 来自 unanswered_question 表
        SELECT
          DATE_FORMAT(CONVERT_TZ(uq.created_at, '+00:00', '+08:00'), '%Y-%m-%d') AS day_zh,
          CAST(COUNT(*) AS SIGNED) AS unanswered_count
        FROM unanswered_question AS uq
        WHERE uq.created_at >= ? AND uq.created_at <= ?
        GROUP BY day_zh
      
        UNION ALL
      
        -- 2) 来自 user_conversations 表（answer = '' OR IS NULL）
        SELECT
          DATE_FORMAT(CONVERT_TZ(uc.create_time, '+00:00', '+08:00'), '%Y-%m-%d') AS day_zh,
          CAST(COUNT(*) AS SIGNED) AS unanswered_count
        FROM user_conversations AS uc
        WHERE
          uc.create_time >= ? 
          AND uc.create_time <= ?
          AND (uc.answer = '' OR uc.answer IS NULL)
        GROUP BY day_zh
      ) AS tmp
      GROUP BY tmp.day_zh
      ORDER BY tmp.day_zh
    `;

    const unansweredRows = await em
      .getConnection()
      .execute<{ day_zh: string; unanswered_count: number }[]>(unansweredSql, [
        localStart,
        localEnd,
        localStart,
        localEnd,
      ]);

    // 5. 合并结果
    //    先做两个 map：key=日期字符串；value=数量
    const answeredMap: Record<string, number> = {};
    for (const row of answeredRows) {
      answeredMap[row.day_zh] = row.answered_count;
    }

    const unansweredMap: Record<string, number> = {};
    for (const row of unansweredRows) {
      unansweredMap[row.day_zh] = row.unanswered_count;
    }

    // 6. 按天遍历区间，把结果合并
    const daysInRange = eachDayOfInterval({ start: localStart, end: localEnd });

    const dailyStatistics: z.infer<typeof DailyQuestionStatisticsOutput> = [];
    for (const formattedDate of daysInRange) {
      const answeredCount = answeredMap[formattedDate] || 0;
      const unansweredCount = unansweredMap[formattedDate] || 0;
      const totalCount = answeredCount + unansweredCount;

      dailyStatistics.push({
        date: formattedDate,
        answeredCount,
        unansweredCount,
        totalCount,
      });
    }

    return dailyStatistics;
  });
