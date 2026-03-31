import { EntityManager } from "@mikro-orm/core";
import { TRPCError } from "@trpc/server";
import { Model } from "src/server/db/entities/model";
import { ModelUsageLog } from "src/server/db/entities/modelUsageLog";
import { User } from "src/server/db/entities/user";
import { libraryAdminAuthProcedure } from "src/server/trpc/procedure/base";
import { forkEntityManager } from "src/utils/getOrm";
import { z } from "zod";

export const GetModelUsageHistoryInput = z.object({
  modelId: z.number(),
  startDate: z.string().optional(), // YYYY-MM-DD
  endDate: z.string().optional(), // YYYY-MM-DD
});

export const GetModelUsageHistoryResponseSchema = z.object({
  data: z.array(
    z.object({
      date: z.string(),
      tokenUsage: z.number(),
      inputTokens: z.number(),
      outputTokens: z.number(),
      invokeTimes: z.number(),
    }),
  ),
  message: z.string(),
});

export const getModelUsageHistory = libraryAdminAuthProcedure
  .meta({
    openapi: {
      method: "GET",
      path: "/admin/models/{modelId}/usage-history",
      tags: ["model"],
      summary: "获取模型使用历史",
    },
  })
  .input(GetModelUsageHistoryInput)
  .output(GetModelUsageHistoryResponseSchema)
  .query(async ({ input, ctx: { user } }) => {
    const em: EntityManager = await forkEntityManager();

    const foundUser = await em.findOne(User, { id: Number(user?.id) });
    if (!foundUser) {
      throw new TRPCError({ code: "NOT_FOUND", message: "用户未找到" });
    }

    try {
      const model = await em.findOne(Model, { id: input.modelId });
      if (!model) {
        throw new TRPCError({ code: "NOT_FOUND", message: "模型未找到" });
      }

      // 构建查询条件
      const where: any = { model: model };

      if (input.startDate && input.endDate) {
        const endDate = new Date(input.endDate);
        endDate.setHours(23, 59, 59, 999);
        where.date = {
          $gte: new Date(input.startDate),
          $lte: endDate,
        };
      } else if (input.startDate) {
        where.date = { $gte: new Date(input.startDate) };
      } else if (input.endDate) {
        const endDate = new Date(input.endDate);
        endDate.setHours(23, 59, 59, 999);
        where.date = { $lte: endDate };
      }

      const usageLogs = await em.find(ModelUsageLog, where, {
        orderBy: { date: "ASC" },
      });

      const formattedData = usageLogs.map((log) => ({
        date: typeof log.date === "string" ? log.date : log.date.toISOString().split("T")[0],
        tokenUsage: log.tokenUsage,
        inputTokens: log.inputTokens,
        outputTokens: log.outputTokens,
        invokeTimes: log.invokeTimes,
      }));

      return {
        data: formattedData,
        message: "获取成功",
      };
    } catch (error) {
      if (error instanceof TRPCError) {
        throw error;
      }
      throw new TRPCError({
        code: "INTERNAL_SERVER_ERROR",
        message: "获取模型使用历史失败",
      });
    }
  });
