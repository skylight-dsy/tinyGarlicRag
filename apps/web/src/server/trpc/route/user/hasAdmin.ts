import { EntityManager } from "@mikro-orm/core";
import { Role,User } from "src/server/db/entities/user";
import { authProcedure } from "src/server/trpc/procedure/base"; // 使用 authProcedure 进行鉴权
import { forkEntityManager } from "src/utils/get-orm";
import { z } from "zod";

export const checkAdminExists = authProcedure
  .meta({
    openapi: {
      method: "GET",
      path: "/auth/check-admin",
      tags: ["auth"],
      summary: "检查是否存在 admin 用户",
    },
  })
  .output(
    z.object({
      exists: z.boolean(), // 返回一个布尔值，表示是否存在 admin 用户
    }),
  )
  .query(async ({ ctx }) => {
    const em: EntityManager = await forkEntityManager();

    // 可选：检查是否是已认证用户
    if (!ctx.user) {
      throw new Error("未认证用户无法访问此资源");
    }

    // 查询是否存在角色为 admin 的用户
    const adminUser = await em.findOne(User, { role: Role.ADMIN });

    // 如果存在返回 true，否则返回 false
    return { exists: !!adminUser };
  });
