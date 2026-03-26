import { EntityManager } from "@mikro-orm/core";
import { TRPCError } from "@trpc/server";
import { Model } from "src/server/db/entities/model";
import { ModelHaveTags } from "src/server/db/entities/modelHaveTags";
import { ModelSupply } from "src/server/db/entities/modelSupply";
import { ModelTag } from "src/server/db/entities/modelTag";
import { User } from "src/server/db/entities/user";
import { libraryAdminAuthProcedure } from "src/server/trpc/procedure/base";
import { encryptApiKey } from "src/utils/encryption";
import { forkEntityManager } from "src/utils/getOrm";
import { z } from "zod";

import { clearValidatedApiKey, getValidatedApiKey } from "./validateModel";

// 输入模式
export const CreateModelInput = z.object({
  name: z.string().min(1, "名称不能为空").max(50, "名称不能超过50个字符"),
  modelName: z.string().min(1, "模型名称不能为空"),
  maxContext: z.number().min(1, "最大上下文必须大于0"),
  icon: z.string().optional(),
  desc: z.string().max(200, "模型简介最多200字").optional(),
  permissionLLM: z.boolean(),
  permissionAgent: z.boolean(),
  permissionReport: z.boolean(),
  apiKey: z.string().min(1, "API Key不能为空"),
  apiUrl: z.string().min(1, "API地址不能为空"),
  modelSupplyName: z.string().min(1, "请选择模型供应商"),
  tagNames: z.array(z.string()).min(1, "请至少选择一个能力标签").optional(),
});

// 输出模式
export const CreateModelResponseSchema = z.object({
  status: z.string(),
  message: z.string(),
  id: z.number(),
});

export const createModel = libraryAdminAuthProcedure
  .meta({
    openapi: {
      method: "POST",
      path: "/admin/models",
      tags: ["model"],
      summary: "创建模型",
    },
  })
  .input(CreateModelInput)
  .output(CreateModelResponseSchema)
  .mutation(async ({ input, ctx: { user } }) => {
    const em: EntityManager = await forkEntityManager();

    // 验证用户是否存在
    const foundUser = await em.findOne(User, { id: Number(user?.id) });
    if (!foundUser) {
      throw new TRPCError({ code: "NOT_FOUND", message: "用户未找到" });
    }

    const {
      name,
      modelName,
      maxContext,
      icon,
      desc,
      permissionLLM,
      permissionAgent,
      permissionReport,
      apiKey,
      apiUrl,
      modelSupplyName,
      tagNames = [],
    } = input;

    try {
      // 步骤1: 检查名称是否已存在（排除已删除的模型）
      const existingModels = await em.getConnection().execute<{ id: number }[]>(
        "SELECT id FROM model WHERE name = ? AND is_deleted = 0 LIMIT 1",
        [name],
      );
      if (existingModels.length > 0) {
        throw new TRPCError({ code: "CONFLICT", message: "名称已存在" });
      }

      // 步骤2: 查找模型供应商
      const modelSupply = await em.findOne(ModelSupply, { name: modelSupplyName });
      if (!modelSupply) {
        throw new TRPCError({ code: "BAD_REQUEST", message: "模型供应商不存在" });
      }

      // 步骤3: 处理API Key加密
      let finalApiKey: string;
      let originalApiKey: string;
      if (apiKey === "VALIDATED") {
        const sessionKey = `${user?.id}_${modelName}`;
        const validatedKey = getValidatedApiKey(sessionKey);
        if (!validatedKey) {
          throw new TRPCError({ code: "BAD_REQUEST", message: "API Key验证已过期，请重新验证" });
        }
        finalApiKey = validatedKey;
        originalApiKey = apiKey;
        clearValidatedApiKey(sessionKey);
      } else {
        originalApiKey = apiKey;
        finalApiKey = encryptApiKey(apiKey);
      }

      // 步骤4: 创建模型实体
      const newModel = new Model({
        name,
        modelName,
        maxContext,
        coverImage: icon,
        desc,
        permissionLLM,
        permissionAgent,
        permissionReport,
        apiKey: finalApiKey,
        apiUrl,
        tokenUsage: 0,
        createTime: new Date(),
        modelSupply,
        user: foundUser,
      });

      // 步骤5: 持久化到数据库
      await em.persistAndFlush(newModel);

      // 步骤6: 调用后端接口添加LLM
      try {
        let apiBase = apiUrl;
        const v1Index = apiBase.indexOf("/v1");
        if (v1Index !== -1) {
          apiBase = apiBase.substring(0, v1Index);
        }

        const llmResponse = await fetch("http://10.129.227.177:7861/v1/llm/add_llm", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            llm_factory: modelSupply.name,
            llm_name: modelName,
            model_type: "chat",
            api_key: originalApiKey,
            api_base: apiBase,
          }),
        });
      } catch (error) {
        console.error("调用add_llm接口失败:", error);
      }

      // 步骤7: 处理标签关联
      if (tagNames.length > 0) {
        const tags = await em.find(ModelTag, { tagName: { $in: tagNames } });

        for (const tag of tags) {
          const modelHaveTag = new ModelHaveTags({
            model: newModel,
            tag: tag,
          });
          em.persist(modelHaveTag);
        }

        await em.flush();
      }

      return {
        status: "success",
        message: "模型创建成功",
        id: newModel.id,
      };
    } catch (error) {
      if (error instanceof TRPCError) {
        throw error;
      }
      console.error("创建模型失败 - 真实错误:", error);
      console.error("错误类型:", typeof error);
      console.error("错误名称:", error instanceof Error ? error.name : "未知");
      console.error("错误消息:", error instanceof Error ? error.message : String(error));
      console.error("错误堆栈:", error instanceof Error ? error.stack : "无堆栈");
      throw new TRPCError({
        code: "INTERNAL_SERVER_ERROR",
        message: `创建模型失败: ${error instanceof Error ? error.message : String(error)}`,
      });
    }
  });
