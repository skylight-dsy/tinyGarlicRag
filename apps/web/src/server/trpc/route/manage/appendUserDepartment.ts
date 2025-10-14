import { EntityManager } from "@mikro-orm/core";
import { TRPCError } from "@trpc/server";
import { Department } from "src/server/db/entities/department";
import { DepartmentUserRelation } from "src/server/db/entities/departmentUserRelation";
import { User } from "src/server/db/entities/user";
import { libraryAdminAuthProcedure } from "src/server/trpc/procedure/base";
import { forkEntityManager } from "src/utils/getOrm";
import { z } from "zod";

// 输入模式：支持单个或多个用户ID
export const AppendUserDepartmentInput = z.object({
  userIds: z.union([z.number(), z.array(z.number())]), // 支持单个或数组
  departmentId: z.number(), // 新部门/团队ID
});

// 输出模式
export const AppendUserDepartmentResponse = z.object({
  success: z.boolean(),
  added: z.number(), // 成功添加的用户数量
  message: z.string(),
});

// 路由
export const appendUserDepartment = libraryAdminAuthProcedure
  .meta({
    openapi: {
      method: "POST",
      path: "/users/append-department",
      tags: ["users"],
      summary: "批量为用户添加部门映射关系",
    },
  })
  .input(AppendUserDepartmentInput)
  .output(AppendUserDepartmentResponse)
  .mutation(async ({ input }) => {
    const em: EntityManager = await forkEntityManager();
    // 1. 统一成数组
    const userIds = Array.isArray(input.userIds) ? input.userIds : [input.userIds];
    const departmentId = input.departmentId;

    // 2. 检查部门是否存在
    const department = await em.findOne(Department, { id: departmentId });
    if (!department) {
      throw new TRPCError({ code: "BAD_REQUEST", message: "目标部门不存在" });
    }

    // 3. 查询所有要调整的用户
    const users = await em.find(User, { id: { $in: userIds }, delete: false });
    if (!users.length) {
      throw new TRPCError({ code: "NOT_FOUND", message: "用户不存在" });
    }

    // 4. 批量更新
    users.forEach((user) => {
      user.department = department;
      user.updateTime = new Date();
    });
    await em.persistAndFlush(users);

    // 5. 批量为每个用户添加 departmentUserRelation 映射（避免重复）
    let addedCount = 0;
    for (const user of users) {
      const exists = await em.findOne(DepartmentUserRelation, {
        department,
        user,
      });
      if (!exists) {
        const relation = new DepartmentUserRelation({
          department,
          user,
          createTime: new Date(),
        });
        em.persist(relation);
        addedCount++;
      }
    }
    await em.flush();

    return {
      success: true,
      added: addedCount,
      message: `成功为${addedCount}个用户添加部门映射关系`,
    };
  });

export default appendUserDepartment;
