import { EntityManager } from "@mikro-orm/core";
import { TRPCError } from "@trpc/server";
import { Department } from "src/server/db/entities/department";
import { User } from "src/server/db/entities/user";
import { adminAuthProcedure } from "src/server/trpc/procedure/base";
import { forkEntityManager } from "src/utils/getOrm";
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
export const updateUserDepartment = adminAuthProcedure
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
  .mutation(async ({ input, ctx: _ctx }) => {
    const em: EntityManager = await forkEntityManager();

    // 查找要更新的用户
    const userToUpdate = await em.findOne(User, { id: input.userId });
    if (!userToUpdate) {
      throw new TRPCError({ code: "NOT_FOUND", message: "用户未找到" });
    }

    // 如果 `department` 字段存在，进行校验
    if (input.department !== undefined) {
      if (input.department.trim() === "") {
        throw new TRPCError({ code: "BAD_REQUEST", message: "部门名称不能是空字符或仅包含空格" });
      }
      // 查找部门对象
      const departmentObj = await em.findOne(Department, { name: input.department.trim() });
      if (!departmentObj) {
        throw new TRPCError({ code: "NOT_FOUND", message: "部门不存在" });
      }
      userToUpdate.department = departmentObj;
    }


    userToUpdate.updateTime = new Date(); // 更新更新时间

    // 保存更改
    await em.flush(); // 提交事务，保存更新

    return {
      success: true,
      message: `用户 ${userToUpdate.name} 的部门已更新为 ${input.department}`,
    };
  });
