import { EntityManager } from "@mikro-orm/core";
import { TRPCError } from "@trpc/server";
import { Role,User } from "src/server/db/entities/user";
import { libraryAdminAuthProcedure } from "src/server/trpc/procedure/base";
import { forkEntityManager } from "src/utils/getOrm";
import { z } from "zod";

// 输入模式：支持单个或多个用户ID和目标角色
export const AdjustUserRoleInput = z.object({
  userIds: z.union([z.number(), z.array(z.number())]), // 支持单个或数组
  role: z.enum(["USER", "ADMIN", "LIBRARY_ADMIN"]), // 新角色
});

const RoleMap: Record<Role, string> = {
  USER: "用户",
  ADMIN: "管理员",
  LIBRARY_ADMIN: "智能体管理员",
};


// 输出模式
export const AdjustUserRoleResponse = z.object({
  success: z.boolean(),
  updated: z.number(), // 成功更新的用户数量
  message: z.string(),
});

// 路由
export const adjustUserRole = libraryAdminAuthProcedure
  .meta({
    openapi: {
      method: "POST",
      path: "/users/adjust-role",
      tags: ["users"],
      summary: "批量调整用户角色",
    },
  })
  .input(AdjustUserRoleInput)
  .output(AdjustUserRoleResponse)
  .mutation(async ({ input }) => {
    const em: EntityManager = await forkEntityManager();
    // 1. 统一成数组
    const userIds = Array.isArray(input.userIds) ? input.userIds : [input.userIds];
    const role = input.role;

    // 2. 校验角色
    if (!["USER", "ADMIN", "LIBRARY_ADMIN"].includes(role)) {
      throw new TRPCError({ code: "BAD_REQUEST", message: "非法角色" });
    }

    // 3. 查询所有要调整的用户
    const users = await em.find(User, { id: { $in: userIds }, delete: false });
    if (!users.length) {
      throw new TRPCError({ code: "NOT_FOUND", message: "用户不存在" });
    }

    // 4. 批量更新
    users.forEach((user) => {
      user.role = Role[role];
      user.updateTime = new Date();
    });
    await em.persistAndFlush(users);

    return {
      success: true,
      updated: users.length,
      message: `成功调整${users.length}个用户角色为${RoleMap[role as Role] || role}`,
    };
  });

export default adjustUserRole;
