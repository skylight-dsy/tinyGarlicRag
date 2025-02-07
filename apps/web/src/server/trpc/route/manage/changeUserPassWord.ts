import { EntityManager } from "@mikro-orm/core";
import { TRPCError } from "@trpc/server";
import bcrypt from "bcryptjs";
import { User } from "src/server/db/entities/user";
import { authProcedure } from "src/server/trpc/procedure/base";
import { forkEntityManager } from "src/utils/get-orm";
import { z } from "zod";

// 定义修改密码的输入模式
export const UpdateUserPasswordInput = z.object({
  userId: z.number().min(1), // 目标用户 ID
  newPassword: z.string().min(6, "密码长度至少为 6 位").max(50, "密码长度不能超过 50 位"), // 新密码
});

// 定义修改密码的输出模式
export const UpdateUserPasswordResponse = z.object({
  id: z.number(),
  name: z.string(),
  identity: z.string(),
  role: z.string(),
  updateTime: z.date(),
});

// 创建修改用户密码的路由器
export const updateUserPasswordRouter = authProcedure
  .meta({
    openapi: {
      method: "POST",
      path: "/users/update-password",
      tags: ["users"],
      summary: "管理员修改用户密码",
    },
  })
  .input(UpdateUserPasswordInput)
  .output(UpdateUserPasswordResponse)
  .mutation(async ({ input, ctx: { user } }) => {
    const em: EntityManager = await forkEntityManager();

    // 验证当前用户是否存在
    const currentUser = await em.findOne(User, { id: user?.id });
    if (!currentUser) {
      throw new TRPCError({ code: "NOT_FOUND", message: "当前用户未找到" });
    }

    // 检查当前用户是否有 ADMIN 权限
    if (currentUser.role !== "ADMIN") {
      throw new TRPCError({ code: "FORBIDDEN", message: "没有权限进行此操作" });
    }

    const { userId, newPassword } = input;

    // 验证目标用户是否存在
    const targetUser = await em.findOne(User, { id: userId });
    if (!targetUser) {
      throw new TRPCError({ code: "NOT_FOUND", message: "目标用户未找到" });
    }

    try {
      // 加密新密码
      const hashedPassword = await bcrypt.hash(newPassword, 10);

      // 更新目标用户的密码
      targetUser.password = hashedPassword;
      targetUser.updateTime = new Date();
      await em.persistAndFlush(targetUser);

      // 返回更新后的用户数据
      return {
        id: targetUser.id,
        name: targetUser.name,
        identity: targetUser.identity,
        role: targetUser.role,
        updateTime: targetUser.updateTime,
      };
    } catch (error) {
      throw new TRPCError({
        code: "INTERNAL_SERVER_ERROR",
        message: "更新密码时发生错误",
      });
    }
  });
