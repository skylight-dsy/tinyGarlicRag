import { EntityManager } from "@mikro-orm/core";
import { TRPCError } from "@trpc/server";
import { Role,User } from "src/server/db/entities/user";
import { adminAuthProcedure } from "src/server/trpc/procedure/base";
import { forkEntityManager } from "src/utils/getOrm";
import { z } from "zod";

// 输入模式：指定目标用户和目标角色
export const UpdateUserRoleInput = z.object({
  userId: z.number().min(1), // 目标用户ID
  newRole: z.enum([Role.USER, Role.LIBRARY_ADMIN, Role.ADMIN]), // 新角色
});

// 输出模式：返回更新后的用户数据
export const UpdateUserRoleResponse = z.object({
  id: z.number(),
  name: z.string(),
  identity: z.string(),
  role: z.enum([Role.USER, Role.LIBRARY_ADMIN, Role.ADMIN]),
  phone: z.optional(z.string()),
  email: z.optional(z.string()),
  updateTime: z.date(),
});

// 创建更新用户权限的路由器
export const updateUserRoleRouter = adminAuthProcedure
  .meta({
    openapi: {
      method: "POST",
      path: "/users/update-role",
      tags: ["users"],
      summary: "更改用户角色权限，仅限管理员操作",
    },
  })
  .input(UpdateUserRoleInput)
  .output(UpdateUserRoleResponse)
  .mutation(async ({ input, ctx: { user } }) => {
    const em: EntityManager = await forkEntityManager();

    // 验证当前用户是否存在
    const currentUser = await em.findOne(User, { id: user?.id });
    if (!currentUser) {
      throw new TRPCError({ code: "NOT_FOUND", message: "当前用户未找到" });
    }

    // 检查当前用户是否有 ADMIN 权限
    if (currentUser.role !== Role.ADMIN) {
      throw new TRPCError({ code: "FORBIDDEN", message: "没有权限进行此操作" });
    }

    const { userId, newRole } = input;

    // 验证目标用户是否存在
    const targetUser = await em.findOne(User, { id: userId });
    if (!targetUser) {
      throw new TRPCError({ code: "NOT_FOUND", message: "目标用户未找到" });
    }

    // 检查是否尝试移除最后一个 ADMIN
    if (
      targetUser.role === Role.ADMIN && // 当前是 ADMIN
      newRole !== Role.ADMIN // 新角色不是 ADMIN
    ) {
      const adminCount = await em.count(User, { role: Role.ADMIN });
      if (adminCount <= 1) {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: "系统中至少需要一个 ADMIN 用户，无法更改当前用户角色。",
        });
      }
    }

    // 检查目标用户的角色是否需要更改
    if (targetUser.role === newRole) {
      throw new TRPCError({ code: "BAD_REQUEST", message: "新角色与当前角色相同，无需更新" });
    }

    try {
      // 更新目标用户角色
      targetUser.role = newRole;
      targetUser.updateTime = new Date();
      await em.persistAndFlush(targetUser);

      // 返回更新后的用户数据
      return {
        id: targetUser.id,
        name: targetUser.name,
        identity: targetUser.identity,
        role: targetUser.role,
        phone: targetUser.phone,
        email: targetUser.email,
        updateTime: targetUser.updateTime,
      };
    } catch (error) {
      throw new TRPCError({
        code: "INTERNAL_SERVER_ERROR",
        message: "更新用户角色时发生错误",
      });
    }
  });
