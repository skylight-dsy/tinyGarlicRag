import { EntityManager } from "@mikro-orm/core";
import { TRPCError } from "@trpc/server";
import { Model } from "src/server/db/entities/model";
import { ModelHaveTags } from "src/server/db/entities/modelHaveTags";
import { User } from "src/server/db/entities/user";
import { libraryAdminAuthProcedure } from "src/server/trpc/procedure/base";
import { forkEntityManager } from "src/utils/getOrm";
import { z } from "zod";

// 定义响应模式
export const GetModelsResponseSchema = z.object({
  data: z.array(
    z.object({
      id: z.number(),
      name: z.string(),
      modelName: z.string(),
      maxContext: z.number(),
      desc: z.string().nullable(),
      coverImage: z.string().nullable().optional(),
      permissionLLM: z.boolean(),
      permissionAgent: z.boolean(),
      permissionReport: z.boolean(),
      tokenUsage: z.number(),
      createTime: z.date(),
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
  ),
  message: z.string(),
});

export const getModels = libraryAdminAuthProcedure
  .meta({
    openapi: {
      method: "GET",
      path: "/admin/models",
      tags: ["model"],
      summary: "获取模型列表",
    },
  })
  .output(GetModelsResponseSchema)
  .query(async ({ ctx: { user } }) => {
    const em: EntityManager = await forkEntityManager();

    // 验证用户是否存在
    const foundUser = await em.findOne(User, { id: Number(user?.id) });
    if (!foundUser) {
      throw new TRPCError({ code: "NOT_FOUND", message: "用户未找到" });
    }

    try {
      const models = await em.find(Model, { isDeleted: false }, {
        populate: ["modelSupply"],
        orderBy: { createTime: "desc" },
      });

      const formattedModels = await Promise.all(models.map(async (model) => {
        // 根据激活状态和权限状态判断模型状态
        let status = "使用中";
        if (!model.activate || (!model.permissionLLM && !model.permissionAgent && !model.permissionReport)) {
          status = "停用";
        } else if (model.healthStatus === "unhealthy") {
          status = "异常";
        }

        // 获取标签信息
        const modelHaveTags = await em.find(ModelHaveTags, { model: model.id }, {
          populate: ["tag"],
        });

        // 标签去重：根据tagName去重
        const uniqueTags = modelHaveTags.reduce<{ id: number; tagName: string }[]>((acc, relation) => {
          const tagName = relation.tag.tagName;
          // 检查是否已存在相同tagName
          if (!acc.some((tag) => tag.tagName === tagName)) {
            acc.push({
              id: relation.tag.id,
              tagName: tagName,
            });
          }
          return acc;
        }, []);

        return {
          id: model.id,
          name: model.name,
          modelName: model.modelName,
          maxContext: model.maxContext,
          desc: model.desc || null,
          coverImage: model.coverImage,
          permissionLLM: model.permissionLLM,
          permissionAgent: model.permissionAgent,
          permissionReport: model.permissionReport,
          tokenUsage: model.tokenUsage,
          createTime: model.createTime!,
          modelSupply: {
            id: model.modelSupply.id,
            name: model.modelSupply.name,
          },
          tags: uniqueTags,
          status,
        };
      }));

      return {
        data: formattedModels,
        message: "获取成功",
      };
    } catch {
      throw new TRPCError({
        code: "INTERNAL_SERVER_ERROR",
        message: "获取模型列表失败",
      });
    }
  });

