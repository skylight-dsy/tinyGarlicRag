import { EntityManager } from "@mikro-orm/core";
import { TRPCError } from "@trpc/server";
import { libraryAdminAuthProcedure } from "src/server/trpc/procedure/base";
import dayjs, { eachDayOfInterval } from "src/utils/dayjs";
import { forkEntityManager } from "src/utils/getOrm";
import { z } from "zod";

const DateRangeInput = z.object({
  startTime: z.string(),
  endTime: z.string(),
});

export const getDailyModelTokenStats = libraryAdminAuthProcedure
  .input(DateRangeInput)
  .output(z.array(z.object({
    date: z.string(),
    models: z.array(z.object({
      modelName: z.string(),
      inputTokens: z.number(),
      outputTokens: z.number(),
      totalTokens: z.number(),
    })),
    totalInputTokens: z.number(),
    totalOutputTokens: z.number(),
    totalTokens: z.number(),
  })))
  .query(async ({ input, ctx: { user } }) => {
    const em: EntityManager = await forkEntityManager();

    if (!user) {
      throw new TRPCError({ code: "UNAUTHORIZED", message: "用户未认证" });
    }

    const localStart = dayjs(input.startTime).toDate();
    const localEnd = dayjs(input.endTime).toDate();

    // 查询每个模型每天的输入/输出token
    const sql = `
      SELECT
        mul.date AS day,
        m.name AS model_name,
        CAST(COALESCE(SUM(mul.input_tokens), 0) AS SIGNED) AS input_tokens,
        CAST(COALESCE(SUM(mul.output_tokens), 0) AS SIGNED) AS output_tokens,
        CAST(COALESCE(SUM(mul.token_usage), 0) AS SIGNED) AS total_tokens
      FROM model_usage_log mul
      JOIN model m ON mul.model_id = m.id
      WHERE mul.date >= ? AND mul.date <= ?
        AND m.is_deleted = 0
      GROUP BY mul.date, m.id, m.name
      ORDER BY mul.date, m.name
    `;

    const rows = await em.getConnection().execute<{
      day: string;
      model_name: string;
      input_tokens: number;
      output_tokens: number;
      total_tokens: number;
    }[]>(sql, [localStart, localEnd]);

    // 按日期分组
    const byDate: Record<string, typeof rows> = {};
    for (const row of rows) {
      const dateStr = typeof row.day === "string"
        ? row.day.slice(0, 10)
        : dayjs(row.day).format("YYYY-MM-DD");
      if (!byDate[dateStr]) byDate[dateStr] = [];
      byDate[dateStr].push(row);
    }

    // 遍历日期区间，填充每天数据
    const daysInRange = eachDayOfInterval({ start: localStart, end: localEnd });

    return daysInRange.map((dateStr) => {
      const dayRows = byDate[dateStr] || [];
      const models = dayRows.map((r) => ({
        modelName: r.model_name,
        inputTokens: Number(r.input_tokens),
        outputTokens: Number(r.output_tokens),
        totalTokens: Number(r.total_tokens),
      }));

      return {
        date: dateStr,
        models,
        totalInputTokens: models.reduce((s, m) => s + m.inputTokens, 0),
        totalOutputTokens: models.reduce((s, m) => s + m.outputTokens, 0),
        totalTokens: models.reduce((s, m) => s + m.totalTokens, 0),
      };
    });
  });
