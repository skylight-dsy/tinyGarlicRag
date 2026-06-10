import { EntityManager } from "@mikro-orm/core";
import { TRPCError } from "@trpc/server";
import { Model } from "src/server/db/entities/model";
import { User } from "src/server/db/entities/user";
import { checkModelHealthWithRetry } from "src/server/modelHealthCheck";
import { libraryAdminAuthProcedure } from "src/server/trpc/procedure/base";
import { decryptApiKey, encryptApiKey } from "src/utils/encryption";
import { forkEntityManager } from "src/utils/getOrm";
import { z } from "zod";

// 临时存储验证成功的API key
const validatedApiKeys = new Map<string, string>();

export const ValidateModelSchema = z.object({
  modelName: z.string().min(1, "模型名称不能为空"),
  apiUrl: z.string().url("API地址格式不正确"),
  apiKey: z.string().optional(),
  modelId: z.number().optional(), // 配置页面需要传入模型ID
}).superRefine((data, ctx) => {
  if (!data.modelId && !data.apiKey?.trim()) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: "API Key不能为空",
      path: ["apiKey"],
    });
  }
});

export const ValidateModelResponseSchema = z.object({
  status: z.string(),
  message: z.string(),
  attempts: z.number().optional(),
});

export const validateModel = libraryAdminAuthProcedure
  .meta({
    openapi: {
      method: "POST",
      path: "/admin/models/validate",
      tags: ["model"],
      summary: "验证模型配置",
    },
  })
  .input(ValidateModelSchema)
  .output(ValidateModelResponseSchema)
  .mutation(async ({ input, ctx: { user } }) => {
    const { modelName, apiUrl, apiKey, modelId } = input;

    try {
      let encryptedKey: string | undefined;
      let plainApiKey = apiKey?.trim();
      let modelToUpdate: Model | null = null;

      if (modelId) {
        const em: EntityManager = await forkEntityManager();
        const foundUser = await em.findOne(User, { id: Number(user?.id) });
        if (!foundUser) {
          throw new TRPCError({ code: "NOT_FOUND", message: "用户未找到" });
        }

        modelToUpdate = await em.findOne(Model, { id: modelId });
        if (!modelToUpdate) {
          throw new TRPCError({ code: "NOT_FOUND", message: "模型未找到" });
        }

        if (!plainApiKey || plainApiKey === "******") {
          plainApiKey = decryptApiKey(modelToUpdate.apiKey);
        } else {
          encryptedKey = encryptApiKey(plainApiKey);
        }
      } else if (plainApiKey) {
        encryptedKey = encryptApiKey(plainApiKey);
      }

      if (!plainApiKey) {
        return {
          status: "error",
          message: "验证失败：API Key不能为空",
        };
      }

      const result = await checkModelHealthWithRetry({
        apiUrl,
        apiKey: plainApiKey,
        modelName,
      });

      if (result.ok) {
        // 验证成功，加密保存API Key
        if (modelId) {
          const em: EntityManager = await forkEntityManager();
          const managedModel = await em.findOne(Model, { id: modelId });
          if (managedModel) {
            managedModel.healthStatus = "healthy";
            managedModel.lastHealthCheck = new Date();
            managedModel.activate = true;
            if (encryptedKey) {
              managedModel.apiKey = encryptedKey;
            }
            await em.flush();
          }
        } else {
          // 创建模式：临时存储加密的key，使用更简单的key格式
          const sessionKey = `${user?.id}_${modelName}`;
          validatedApiKeys.set(sessionKey, encryptedKey!);

          // 5分钟后清理
          setTimeout(() => {
            validatedApiKeys.delete(sessionKey);
          }, 5 * 60 * 1000);
        }

        return {
          status: "success",
          message: result.message || "验证成功！模型配置正确",
          attempts: result.attempts,
        };
      } else {
        return {
          status: "error",
          message: `验证失败：${result.message}`,
          attempts: result.attempts,
        };
      }
    } catch (error: any) {
      return {
        status: "error",
        message: `验证失败：${error.message}`,
      };
    }
  });

// 导出函数供createModel使用
export function getValidatedApiKey(sessionKey: string): string | undefined {
  return validatedApiKeys.get(sessionKey);
}

export function clearValidatedApiKey(sessionKey: string): void {
  validatedApiKeys.delete(sessionKey);
}
