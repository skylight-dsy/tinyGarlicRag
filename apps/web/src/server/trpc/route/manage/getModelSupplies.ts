import { EntityManager } from "@mikro-orm/core";
import { TRPCError } from "@trpc/server";
import { ModelSupply } from "src/server/db/entities/modelSupply";
import { User } from "src/server/db/entities/user";
import { libraryAdminAuthProcedure } from "src/server/trpc/procedure/base";
import { forkEntityManager } from "src/utils/getOrm";
import { z } from "zod";

// 定义响应模式
export const GetModelSuppliesResponseSchema = z.object({
  data: z.array(
    z.object({
      id: z.number(),
      name: z.string(),
    }),
  ),
  message: z.string(),
});

export const getModelSupplies = libraryAdminAuthProcedure
  .meta({
    openapi: {
      method: "GET",
      path: "/admin/modelSupplies",
      tags: ["model"],
      summary: "获取模型供应商",
    },
  })
  .output(GetModelSuppliesResponseSchema)
  .query(async ({ ctx: { user } }) => {
    const em: EntityManager = await forkEntityManager();

    // 验证用户是否存在
    const foundUser = await em.findOne(User, { id: Number(user?.id) });
    if (!foundUser) {
      throw new TRPCError({ code: "NOT_FOUND", message: "用户未找到" });
    }

    try {
      const supplies = await em.find(ModelSupply, {});

      // 去重处理
      const uniqueSupplies = supplies.reduce((acc, supply) => {
        if (!acc.find((s) => s.name === supply.name)) {
          acc.push(supply);
        }
        return acc;
      }, [] as ModelSupply[]);

      return {
        data: uniqueSupplies.map((supply) => ({
          id: supply.id,
          name: supply.name,
        })),
        message: "获取成功",
      };
    } catch (error) {
      throw new TRPCError({
        code: "INTERNAL_SERVER_ERROR",
        message: "获取模型供应商失败",
      });
    }
  });
