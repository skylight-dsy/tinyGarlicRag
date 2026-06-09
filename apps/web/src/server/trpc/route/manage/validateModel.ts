import { EntityManager } from "@mikro-orm/core";
import { TRPCError } from "@trpc/server";
import { Model } from "src/server/db/entities/model";
import { User } from "src/server/db/entities/user";
import { buildChatCompletionBody } from "src/server/modelRequestAdapter";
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
});

export const ValidateModelResponseSchema = z.object({
  status: z.string(),
  message: z.string(),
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
    const trimmedApiKey = apiKey?.trim();
    const shouldReuseSavedApiKey = !trimmedApiKey || trimmedApiKey === "******";
    let effectiveApiKey = trimmedApiKey;
    let existingModel: Model | null = null;

    try {
      if (modelId) {
        const em: EntityManager = await forkEntityManager();
        existingModel = await em.findOne(Model, { id: modelId, isDeleted: false });

        if (!existingModel) {
          throw new TRPCError({ code: "NOT_FOUND", message: "模型未找到" });
        }
      }

      if (shouldReuseSavedApiKey) {
        if (!existingModel?.apiKey) {
          return {
            status: "error",
            message: "请填写 API Key 后再验证",
          };
        }

        effectiveApiKey = existingModel.apiKey.includes(":")
          ? decryptApiKey(existingModel.apiKey)
          : existingModel.apiKey;
      }

      if (!effectiveApiKey) {
        return {
          status: "error",
          message: "请填写 API Key 后再验证",
        };
      }

      const response = await fetch(apiUrl, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${effectiveApiKey}`,
        },
        body: JSON.stringify(buildChatCompletionBody({
          model: modelName,
          messages: [{
            role: "user",
            content: "hi",
          }],
          maxTokens: 5,
        })),
      });

      if (response.status === 200) {
        const encryptedKey = encryptApiKey(effectiveApiKey);
        // 验证成功，加密保存API Key
        if (modelId) {
          const em: EntityManager = await forkEntityManager();
          const foundUser = await em.findOne(User, { id: Number(user?.id) });
          if (!foundUser) {
            throw new TRPCError({ code: "NOT_FOUND", message: "用户未找到" });
          }

          const model = await em.findOne(Model, { id: modelId, isDeleted: false });
          if (model) {
            if (!shouldReuseSavedApiKey) {
              model.apiKey = encryptedKey;
            }
            model.healthStatus = "healthy";
            model.lastHealthCheck = new Date();
            await em.flush();
          }
        } else {
          // 创建模式：临时存储加密的key，使用更简单的key格式
          const sessionKey = `${user?.id}_${modelName}`;
          validatedApiKeys.set(sessionKey, encryptedKey);

          // 5分钟后清理
          setTimeout(() => {
            validatedApiKeys.delete(sessionKey);
          }, 5 * 60 * 1000);
        }

        return {
          status: "success",
          message: modelId ? "验证成功！模型已恢复为可用状态" : "验证成功！模型配置正确",
        };
      } else {
        return {
          status: "error",
          message: `验证失败：HTTP ${response.status}`,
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
