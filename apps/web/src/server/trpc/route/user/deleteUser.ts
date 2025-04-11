import { EntityManager } from "@mikro-orm/core";
import { TRPCError } from "@trpc/server";
import { User } from "src/server/db/entities/user";
import { Role } from "src/server/db/entities/user";
import { adminAuthProcedure } from "src/server/trpc/procedure/base";
import { forkEntityManager } from "src/utils/getOrm";
import { z } from "zod";


// 定义输入和输出类型

// 输入模型：接收 `userId`
export const DeleteUserInput = z.object({
  userId: z.number().min(1), // 用户ID
});

// 输出模型：返回成功与否的信息
export const DeleteUserResponse = z.object({
  success: z.boolean(),
  message: z.string(),
});

// 后端函数：逻辑删除用户
export const deleteUser = adminAuthProcedure
  .meta({
    openapi: {
      method: "POST",
      path: "/user/delete",
      tags: ["user"],
      summary: "逻辑删除用户",
    },
  })
  .input(DeleteUserInput) // 输入模型
  .output(DeleteUserResponse) // 输出模型
  .mutation(async ({ input, ctx }) => {
    const em: EntityManager = await forkEntityManager();

    const currentUser = ctx.user; // 假设 ctx.user 中包含当前用户信息

    // 验证用户是否有权限（例如管理员权限）
    if (!currentUser || currentUser.role !== "ADMIN") {
      throw new TRPCError({ code: "FORBIDDEN", message: "你没有权限删除该用户" });
    }

    // 检查是否尝试删除自己
    if (currentUser.id === input.userId) {
      throw new TRPCError({
        code: "BAD_REQUEST",
        message: "不能删除自己",
      });
    }

    // 查找要删除的用户
    const userToDelete = await em.findOne(User, { id: input.userId, delete: false });
    if (!userToDelete) {
      throw new TRPCError({ code: "NOT_FOUND", message: "用户未找到或已被删除" });
    }

    // 检查是否尝试删除系统的最后一个 ADMIN 用户
    const adminCount = await em.count(User, { role: Role.ADMIN, delete: false });
    if (userToDelete.role === "ADMIN" && adminCount === 1) {
      throw new TRPCError({
        code: "BAD_REQUEST",
        message: "不能删除系统中的最后一个管理员用户",
      });
    }

    // 更新删除标志
    userToDelete.delete = true;
    userToDelete.updateTime = new Date(); // 更新更新时间

    // 更新 identity 字段，添加唯一时间戳
    const timestamp = new Date().getTime(); // 获取当前时间戳（毫秒）
    userToDelete.identity = `${userToDelete.identity}_${timestamp}`;

    // 保存更改
    await em.flush(); // 提交事务，保存更新

    return {
      success: true,
      message: `用户 ${userToDelete.name} 已被标记为删除，且其身份标识已更新`,
    };
  });
