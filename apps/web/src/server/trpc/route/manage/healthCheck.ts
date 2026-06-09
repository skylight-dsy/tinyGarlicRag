/* eslint-disable @stylistic/comma-dangle */
import { EntityManager } from "@mikro-orm/core";
import { TRPCError } from "@trpc/server";
import fetch from "node-fetch";
import { Model } from "src/server/db/entities/model";
import { User } from "src/server/db/entities/user";
import { buildChatCompletionBody } from "src/server/modelRequestAdapter";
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
      const apiUrl = model.apiUrl;

      // 发送测试请求
      const response = await fetch(apiUrl, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify(buildChatCompletionBody({
          model: model.modelName,
          messages: [{ role: "user", content: "Hello" }],
          maxTokens: 10,
        })),
      });

      const isHealthy = response.ok;

      // 更新健康状态
      model.healthStatus = isHealthy ? "healthy" : "unhealthy";
      model.lastHealthCheck = new Date();
      await em.flush();

      return {
        status: "success",
        healthy: isHealthy,
        statusCode: response.status,
        message: isHealthy ? "模型健康" : `模型异常: ${response.status}`,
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
