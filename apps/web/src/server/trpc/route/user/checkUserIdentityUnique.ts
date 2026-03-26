import { EntityManager } from "@mikro-orm/core";
import { User } from "src/server/db/entities/user"; // 假设 User 类的路径
import { authProcedure } from "src/server/trpc/procedure/base";
import { forkEntityManager } from "src/utils/getOrm";
import { z } from "zod";

// 检查用户 identity 是否唯一
export const checkUserIdentityUnique = authProcedure
  .meta({
    openapi: {
      method: "POST",
      path: "/user/check-identity",
      tags: ["user"],
      summary: "检查用户 identity 是否唯一",
    },
  })
  .input(z.object({ identity: z.string() })) // 定义 API 的输入结构，传入 identity
  .mutation(async ({ input, ctx: { user: _user } }) => {
    // 获取 EntityManager
    const em: EntityManager = await forkEntityManager();

    // 检查 identity 是否存在
    const existingUser = await em.findOne(User, { identity: input.identity });

    if (existingUser) {
      return {
        code: "ERROR",
        error: { message: "该用户 ID 已存在" },
      };
    }

    return {
      code: "SUCCESS",
      data: { message: "该用户 ID 可用" },
    };
  });
