import { EntityManager } from "@mikro-orm/core";
import { TRPCError } from "@trpc/server";
import { User } from "src/server/db/entities/user";
import { Role } from "src/server/db/entities/user";
import { adminAuthProcedure } from "src/server/trpc/procedure/base";
import { forkEntityManager } from "src/utils/getOrm";
import { z } from "zod";

// 定义输入和输出类型
export const ChangeUserStatusInput = z.object({
  userId: z.number().min(1),
  enabled: z.boolean(),
});

export const ChangeUserStatusResponse = z.object({
  success: z.boolean(),
  message: z.string(),
});

// 后端函数：停用/启用用户
export const changeUserStatus = adminAuthProcedure
  .meta({
    openapi: {
      method: "POST",
      path: "/user/change-status",
      tags: ["user"],
      summary: "停用或启用用户",
    },
  })
  .input(ChangeUserStatusInput)
  .output(ChangeUserStatusResponse)
  .mutation(async ({ input, ctx }) => {
    const em: EntityManager = await forkEntityManager();
    const currentUser = ctx.user;

    // 验证管理员权限
    if (!currentUser || currentUser.role !== "ADMIN") {
      throw new TRPCError({
        code: "FORBIDDEN",
        message: "你没有权限执行此操作",
      });
    }

    // 检查是否尝试停用自己
    if (currentUser.id === input.userId) {
      throw new TRPCError({
        code: "BAD_REQUEST",
        message: "不能操作自己的账号",
      });
    }

    // 查找要操作的用户
    const targetUser = await em.findOne(User, { id: input.userId, delete: false });
    if (!targetUser) {
      throw new TRPCError({
        code: "NOT_FOUND",
        message: "用户未找到或已被删除",
      });
    }

    // 检查是否尝试停用最后一个管理员
    if (targetUser.role === "ADMIN" && !input.enabled) {
      const activeAdminCount = await em.count(User, {
        role: Role.ADMIN,
        delete: false,
        enabled: true,
      });

      if (activeAdminCount === 1) {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: "不能停用系统中的最后一个活跃管理员",
        });
      }
    }

    // 更新用户状态
    targetUser.enabled = input.enabled;
    targetUser.updateTime = new Date();

    await em.flush();

    const action = input.enabled ? "启用" : "停用";
    return {
      success: true,
      message: `用户 ${targetUser.name} 已被${action}`,
    };
  });
