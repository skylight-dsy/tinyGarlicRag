import { EntityManager } from "@mikro-orm/core";
import { TRPCError } from "@trpc/server";
import { Model } from "src/server/db/entities/model";
import { ModelHaveTags } from "src/server/db/entities/modelHaveTags";
import { ModelSupply } from "src/server/db/entities/modelSupply";
import { ModelTag } from "src/server/db/entities/modelTag";
import { User } from "src/server/db/entities/user";
import { libraryAdminAuthProcedure } from "src/server/trpc/procedure/base";
import { forkEntityManager } from "src/utils/getOrm";
import { z } from "zod";

// 输入模式
export const CreateModelInput = z.object({
  modelName: z.string().min(2, "模型名称至少2个字符").max(20, "模型名称最多20个字符"),
  maxContext: z.number().min(1, "最大上下文必须大于0"),
  coverImage: z.string().optional(),
  desc: z.string().max(200, "模型简介最多200字").optional(),
  permissionLLM: z.boolean(),
  permissionAgent: z.boolean(),
  permissionReport: z.boolean(),
  apiKey: z.string().min(1, "API Key不能为空"),
  apiUrl: z.string().min(1, "API地址不能为空"),
  modelSupplyId: z.number().min(1, "请选择模型供应商"),
  tagNames: z.array(z.string()).optional(),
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
      modelName,
      maxContext,
      coverImage,
      desc,
      permissionLLM,
      permissionAgent,
      permissionReport,
      apiKey,
      apiUrl,
      modelSupplyId,
      tagNames = [],
    } = input;

    try {
      // 检查模型名称是否已存在
      const existingModel = await em.findOne(Model, { modelName });
      if (existingModel) {
        throw new TRPCError({ code: "CONFLICT", message: "模型名称已存在" });
      }

      // 查找模型供应商
      const modelSupply = await em.findOne(ModelSupply, { id: modelSupplyId });
      if (!modelSupply) {
        throw new TRPCError({ code: "BAD_REQUEST", message: "模型供应商不存在" });
      }

      // 创建模型
      const newModel = new Model({
        modelName,
        maxContext,
        coverImage,
        desc,
        permissionLLM,
        permissionAgent,
        permissionReport,
        apiKey,
        apiUrl,
        tokenUsage: 0,
        createTime: new Date(),
        modelSupply,
      });

      await em.persistAndFlush(newModel);
      console.log(tagNames);
      // 处理标签关联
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
      throw new TRPCError({
        code: "INTERNAL_SERVER_ERROR",
        message: "创建模型失败",
      });
    }
  });
