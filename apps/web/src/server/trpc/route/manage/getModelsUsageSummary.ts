import { EntityManager } from "@mikro-orm/core";
import { TRPCError } from "@trpc/server";
import { ModelUsageLog } from "src/server/db/entities/modelUsageLog";
import { User } from "src/server/db/entities/user";
import { libraryAdminAuthProcedure } from "src/server/trpc/procedure/base";
import { forkEntityManager } from "src/utils/getOrm";
import { z } from "zod";

const DEFAULT_RANGE_DAYS = 7;

export const GetModelsUsageSummaryInput = z.object({
  days: z.number().int().min(1).max(365).default(DEFAULT_RANGE_DAYS),
});

export const GetModelsUsageSummaryResponseSchema = z.object({
  data: z.object({
    days: z.number(),
    startDate: z.string(),
    endDate: z.string(),
    totalTokenUsage: z.number(),
    totalInputTokens: z.number(),
    totalOutputTokens: z.number(),
    totalInvokeTimes: z.number(),
  }),
  message: z.string(),
});

export const getModelsUsageSummary = libraryAdminAuthProcedure
  .meta({
    openapi: {
      method: "GET",
      path: "/admin/models/usage-summary",
      tags: ["model"],
      summary: "获取所有模型在最近指定天数内的用量汇总",
    },
  })
  .input(GetModelsUsageSummaryInput)
  .output(GetModelsUsageSummaryResponseSchema)
  .query(async ({ input, ctx: { user } }) => {
    const em: EntityManager = await forkEntityManager();

    const end = new Date();
    end.setHours(23, 59, 59, 999);
    const start = new Date();
    start.setDate(start.getDate() - (input.days - 1));
    start.setHours(0, 0, 0, 0);

    try {
      const logs = await em.find(ModelUsageLog, {
        date: { $gte: start, $lte: end },
      });

      const totals = logs.reduce(
        (acc, log) => {
          acc.totalTokenUsage += log.tokenUsage;
          acc.totalInputTokens += log.inputTokens;
          acc.totalOutputTokens += log.outputTokens;
          acc.totalInvokeTimes += log.invokeTimes;
          return acc;
        },
        { totalTokenUsage: 0, totalInputTokens: 0, totalOutputTokens: 0, totalInvokeTimes: 0 },
      );

      return {
        data: {
          days: input.days,
          startDate: start.toISOString().split("T")[0],
          endDate: end.toISOString().split("T")[0],
          ...totals,
        },
        message: "获取成功",
      };
    } catch {
      throw new TRPCError({
        code: "INTERNAL_SERVER_ERROR",
        message: "获取模型用量汇总失败",
      });
    }
  });
