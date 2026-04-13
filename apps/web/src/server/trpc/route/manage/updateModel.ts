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

export const UpdateModelSchema = z.object({
  id: z.number().min(1, "模型 ID 不能为空"),
  name: z.string().min(1, "名称不能为空").max(50, "名称不能超过50个字符").optional(),
  modelName: z.string().optional(),
  maxContext: z.number().optional(),
  icon: z.string().nullable().optional(),
  desc: z.string().optional(),
  permissionLLM: z.boolean().optional(),
  permissionAgent: z.boolean().optional(),
  permissionReport: z.boolean().optional(),
  apiUrl: z.string().optional(),
  apiKey: z.string().optional(),
  modelSupplyName: z.string().optional(),
  tagNames: z.array(z.string()).min(1, "请至少选择一个能力标签").optional(),
});

export const UpdateModelResponseSchema = z.object({
  status: z.string(),
  message: z.string(),
  modelId: z.number(),
});

export const updateModel = libraryAdminAuthProcedure
  .meta({
    openapi: {
      method: "PUT",
      path: "/admin/models/{id}",
      tags: ["model"],
      summary: "更新模型信息",
    },
  })
  .input(UpdateModelSchema)
  .output(UpdateModelResponseSchema)
  .mutation(async ({ input, ctx: { user } }) => {
    const em: EntityManager = await forkEntityManager();

    const foundUser = await em.findOne(User, { id: Number(user?.id) });
    if (!foundUser) {
      throw new TRPCError({ code: "NOT_FOUND", message: "用户未找到" });
    }

    const model = await em.findOne(Model, { id: input.id });
    if (!model) {
      throw new TRPCError({ code: "NOT_FOUND", message: "模型未找到" });
    }

    try {
      // 更新基本字段
      if (input.name !== undefined) {
        // 检查名称是否与其他未删除模型重复
        const existingModel = await em.findOne(Model, { name: input.name, isDeleted: false });
        if (existingModel && existingModel.id !== model.id) {
          throw new TRPCError({ code: "CONFLICT", message: "名称已存在" });
        }
        model.name = input.name;
      }
      if (input.modelName !== undefined) model.modelName = input.modelName;
      if (input.maxContext !== undefined) model.maxContext = input.maxContext;
      if (input.icon !== undefined) model.coverImage = input.icon ?? undefined;
      if (input.desc !== undefined) model.desc = input.desc;
      if (input.permissionLLM !== undefined) model.permissionLLM = input.permissionLLM;
      if (input.permissionAgent !== undefined) model.permissionAgent = input.permissionAgent;
      if (input.permissionReport !== undefined) model.permissionReport = input.permissionReport;
      if (input.apiUrl !== undefined) model.apiUrl = input.apiUrl;
      if (input.apiKey !== undefined && input.apiKey !== "******") {
        model.apiKey = encryptApiKey(input.apiKey);
      }
      if (input.modelSupplyName !== undefined) {
        const modelSupply = await em.findOne(ModelSupply, { name: input.modelSupplyName });
        if (modelSupply) {
          model.modelSupply = modelSupply;
        }
      }

      // 更新标签
      if (input.tagNames !== undefined) {
        // 删除现有标签关系
        const existingRelations = await em.find(ModelHaveTags, { model: model.id });
        await em.removeAndFlush(existingRelations);

        // 添加新标签关系
        for (const tagName of input.tagNames) {
          const tag = await em.findOne(ModelTag, { tagName });
          if (tag) {
            const relation = new ModelHaveTags({ model, tag });
            em.persist(relation);
          }
        }
      }

      await em.flush();

      return {
        status: "success",
        message: "模型更新成功",
        modelId: model.id,
      };
    } catch (error) {
      if (error instanceof TRPCError) {
        throw error;
      }
      throw new TRPCError({
        code: "INTERNAL_SERVER_ERROR",
        message: "更新模型失败",
      });
    }
  });
