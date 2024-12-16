import { EntityManager } from "@mikro-orm/core";
import { TRPCError } from "@trpc/server";
import { User } from "src/server/db/entities/user";
import { authProcedure } from "src/server/trpc/procedure/base";
import { forkEntityManager } from "src/utils/get-orm";
import { z } from "zod";

// 定义输入和输出类型

// 输入模型：接收 `userId` 和 `department`
export const UpdateUserDepartmentInput = z.object({
  userId: z.number().min(1), // 用户ID
  department: z.string().min(1), // 新部门名称
});

// 输出模型：返回成功与否的信息
export const UpdateUserDepartmentResponse = z.object({
  success: z.boolean(),
  message: z.string(),
});

// 后端函数：更新用户部门
export const updateUserDepartment = authProcedure
  .meta({
    openapi: {
      method: "POST",
      path: "/user/update-department",
      tags: ["user"],
      summary: "更新用户部门",
    },
  })
  .input(UpdateUserDepartmentInput) // 输入模型
  .output(UpdateUserDepartmentResponse) // 输出模型
  .mutation(async ({ input, ctx }) => {
    const em: EntityManager = await forkEntityManager();

    const currentUser = ctx.user; // 假设 ctx.user 中包含当前用户信息

    // 验证用户是否有权限（例如管理员权限）
    if (currentUser && currentUser.role !== "ADMIN") {
      throw new TRPCError({ code: "FORBIDDEN", message: "你没有权限更新该用户的部门" });
    }

    // 查找要更新的用户
    const userToUpdate = await em.findOne(User, { id: input.userId });
    if (!userToUpdate) {
      throw new TRPCError({ code: "NOT_FOUND", message: "用户未找到" });
    }

    // 更新部门信息
    userToUpdate.department = input.department;
    userToUpdate.updateTime = new Date(); // 更新更新时间

    // 保存更改
    await em.flush(); // 提交事务，保存更新

    return {
      success: true,
      message: `用户 ${userToUpdate.name} 的部门已更新为 ${input.department}`,
    };
  });
