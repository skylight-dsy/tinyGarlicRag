import { EntityManager } from "@mikro-orm/core";
import { TRPCError } from "@trpc/server";
import { ModelTag } from "src/server/db/entities/modelTag";
import { User } from "src/server/db/entities/user";
import { libraryAdminAuthProcedure } from "src/server/trpc/procedure/base";
import { forkEntityManager } from "src/utils/getOrm";
import { z } from "zod";

// 定义响应模式
export const GetModelTagsResponseSchema = z.object({
  data: z.array(
    z.object({
      id: z.number(),
      tagName: z.string(),
    }),
  ),
  message: z.string(),
});

export const getModelTags = libraryAdminAuthProcedure
  .meta({
    openapi: {
      method: "GET",
      path: "/admin/modelTags",
      tags: ["model"],
      summary: "获取模型标签",
    },
  })
  .output(GetModelTagsResponseSchema)
  .query(async ({ ctx: { user } }) => {
    const em: EntityManager = await forkEntityManager();

    // 验证用户是否存在
    const foundUser = await em.findOne(User, { id: Number(user?.id) });
    if (!foundUser) {
      throw new TRPCError({ code: "NOT_FOUND", message: "用户未找到" });
    }

    try {
      const tags = await em.find(ModelTag, {});

      // 去重处理
      const uniqueTags = tags.reduce((acc, tag) => {
        if (!acc.find((t) => t.tagName === tag.tagName)) {
          acc.push(tag);
        }
        return acc;
      }, [] as ModelTag[]);

      return {
        data: uniqueTags.map((tag) => ({
          id: tag.id,
          tagName: tag.tagName,
        })),
        message: "获取成功",
      };
    } catch (error) {
      throw new TRPCError({
        code: "INTERNAL_SERVER_ERROR",
        message: "获取模型标签失败",
      });
    }
  });
