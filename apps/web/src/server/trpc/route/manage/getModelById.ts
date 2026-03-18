import { EntityManager } from "@mikro-orm/core";
import { TRPCError } from "@trpc/server";
import { Model } from "src/server/db/entities/model";
import { ModelHaveTags } from "src/server/db/entities/modelHaveTags";
import { User } from "src/server/db/entities/user";
import { libraryAdminAuthProcedure } from "src/server/trpc/procedure/base";
import { forkEntityManager } from "src/utils/getOrm";
import { z } from "zod";

// 定义响应模式
export const GetModelByIdResponseSchema = z.object({
  data: z.object({
    id: z.number(),
    name: z.string(),
    modelName: z.string(),
    maxContext: z.number(),
    desc: z.string().nullable(),
    icon: z.string().nullable().optional(),
    permissionLLM: z.boolean(),
    permissionAgent: z.boolean(),
    permissionReport: z.boolean(),
    tokenUsage: z.number(),
    activate: z.boolean(),
    healthCheckInterval: z.number().nullable().optional(),
    lastHealthCheck: z.date().nullable().optional(),
    healthStatus: z.string().optional(),
    createTime: z.date(),
    apiUrl: z.string().nullable(),
    apiKey: z.string().nullable(),
    modelSupplyId: z.number(),
    modelSupply: z.object({
      id: z.number(),
      name: z.string(),
    }),
    tags: z.array(z.object({
      id: z.number(),
      tagName: z.string(),
    })),
    status: z.string(),
  }),
  message: z.string(),
});

export const getModelById = libraryAdminAuthProcedure
  .meta({
    openapi: {
      method: "GET",
      path: "/admin/models/{id}",
      tags: ["model"],
      summary: "根据ID获取模型详情",
    },
  })
  .input(z.object({ id: z.number() }))
  .output(GetModelByIdResponseSchema)
  .query(async ({ input: { id }, ctx: { user } }) => {
    const em: EntityManager = await forkEntityManager();

    // 验证用户是否存在
    const foundUser = await em.findOne(User, { id: Number(user?.id) });
    if (!foundUser) {
      throw new TRPCError({ code: "NOT_FOUND", message: "用户未找到" });
    }

    try {
      const model = await em.findOne(Model, { id }, {
        populate: ["modelSupply"],
      });

      if (!model) {
        throw new TRPCError({ code: "NOT_FOUND", message: "模型未找到" });
      }

      // 根据权限状态判断模型状态
      let status = "使用中";
      if (!model.permissionLLM && !model.permissionAgent && !model.permissionReport) {
        status = "停用";
      }

      // 获取标签信息
      const modelHaveTags = await em.find(ModelHaveTags, { model: model.id }, {
        populate: ["tag"],
      });

      const tags = modelHaveTags.map((relation) => ({
        id: relation.tag.id,
        tagName: relation.tag.tagName,
      }));

      const formattedModel = {
        id: model.id,
        name: model.name,
        modelName: model.modelName,
        maxContext: model.maxContext,
        desc: model.desc || null,
        icon: model.coverImage,
        permissionLLM: model.permissionLLM,
        permissionAgent: model.permissionAgent,
        permissionReport: model.permissionReport,
        tokenUsage: model.tokenUsage,
        activate: model.activate,
        healthCheckInterval: model.healthCheckInterval,
        lastHealthCheck: model.lastHealthCheck,
        healthStatus: model.healthStatus,
        createTime: model.createTime!,
        apiUrl: model.apiUrl,
        apiKey: model.apiKey?.includes(":") ? "******" : model.apiKey,
        modelSupplyId: model.modelSupply.id,
        modelSupply: {
          id: model.modelSupply.id,
          name: model.modelSupply.name,
        },
        tags,
        status,
      };

      return {
        data: formattedModel,
        message: "获取成功",
      };
    } catch (error) {
      if (error instanceof TRPCError) {
        throw error;
      }
      throw new TRPCError({
        code: "INTERNAL_SERVER_ERROR",
        message: "获取模型详情失败",
      });
    }
  });
