/* eslint-disable @stylistic/comma-dangle */
import { EntityManager } from "@mikro-orm/core";
import { TRPCError } from "@trpc/server";
import { Model } from "src/server/db/entities/model";
import { User } from "src/server/db/entities/user";
import { checkModelHealthWithRetry } from "src/server/modelHealthCheck";
import { libraryAdminAuthProcedure } from "src/server/trpc/procedure/base";
import { decryptApiKey } from "src/utils/encryption";
import { forkEntityManager } from "src/utils/getOrm";
import { z } from "zod";

export const checkModelHealth = libraryAdminAuthProcedure
  .input(
    z.object({
      modelId: z.number(),
    })
  )
  .mutation(async ({ input, ctx: { user } }) => {
    const em: EntityManager = await forkEntityManager();

    const foundUser = await em.findOne(User, { id: Number(user?.id) });
    if (!foundUser) {
      throw new TRPCError({ code: "NOT_FOUND", message: "用户未找到" });
    }

    const model = await em.findOne(Model, { id: input.modelId });
    if (!model) {
      throw new TRPCError({ code: "NOT_FOUND", message: "模型未找到" });
    }

    try {
      const apiKey = decryptApiKey(model.apiKey);
      const result = await checkModelHealthWithRetry({
        apiUrl: model.apiUrl,
        apiKey,
        modelName: model.modelName,
      });

      const isHealthy = result.ok;

      // 更新健康状态
      model.healthStatus = isHealthy ? "healthy" : "unhealthy";
      model.lastHealthCheck = new Date();
      await em.flush();

      return {
        status: "success",
        healthy: isHealthy,
        statusCode: result.statusCode,
        attempts: result.attempts,
        message: result.message,
      };
    } catch (error: any) {
      // 更新为不健康状态
      model.healthStatus = "unhealthy";
      model.lastHealthCheck = new Date();
      await em.flush();

      return {
        status: "error",
        healthy: false,
        message: `健康检查失败: ${error.message}`,
      };
    }
  });

export const updateHealthCheckInterval = libraryAdminAuthProcedure
  .input(
    z.object({
      modelId: z.number(),
      interval: z.number().nullable(),
    })
  )
  .mutation(async ({ input, ctx: { user } }) => {
    const em: EntityManager = await forkEntityManager();

    const foundUser = await em.findOne(User, { id: Number(user?.id) });
    if (!foundUser) {
      throw new TRPCError({ code: "NOT_FOUND", message: "用户未找到" });
    }

    const model = await em.findOne(Model, { id: input.modelId });
    if (!model) {
      throw new TRPCError({ code: "NOT_FOUND", message: "模型未找到" });
    }

    model.healthCheckInterval = input.interval;
    await em.flush();

    return {
      status: "success",
      message: "健康检查间隔已更新",
    };
  });
