import { EntityManager } from "@mikro-orm/core";
import { TRPCError } from "@trpc/server";
import { Department } from "src/server/db/entities/department";
import { DepartmentUserRelation } from "src/server/db/entities/departmentUserRelation";
import { User } from "src/server/db/entities/user";
import { libraryAdminAuthProcedure } from "src/server/trpc/procedure/base";
import { forkEntityManager } from "src/utils/getOrm";
import { z } from "zod";

// 输入模式：支持单个或多个用户ID
export const AdjustUserDepartmentInput = z.object({
  userIds: z.union([z.number(), z.array(z.number())]), // 支持单个或数组
  departmentId: z.number(), // 新部门/团队ID
});

// 输出模式
export const AdjustUserDepartmentResponse = z.object({
  success: z.boolean(),
  updated: z.number(), // 成功更新的用户数量
  message: z.string(),
});

// 路由
export const adjustUserDepartment = libraryAdminAuthProcedure
  .meta({
    openapi: {
      method: "POST",
      path: "/users/adjust-department",
      tags: ["users"],
      summary: "批量调整用户组织部门/团队",
    },
  })
  .input(AdjustUserDepartmentInput)
  .output(AdjustUserDepartmentResponse)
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

    // 5. 删除每个用户除 departmentId 外的所有部门映射
    const relations = await em.find(DepartmentUserRelation,
      { user: { $in: userIds } },
      { populate: ["user", "department"]});

    for (const r of relations) {
      if (r.department.id !== departmentId) {
        em.remove(r);
      }
    }
    em.flush();

    // 6 在 DepartmentUserRelation 表增加映射（如不存在）
    const relationsAfterDelete = await em.find(DepartmentUserRelation,
      { user: { $in: userIds } },
      { populate: ["user", "department"]});
    for (const user of users) {
      if (relationsAfterDelete.find((r) => r.user.id === user.id)) {
        continue;
      }
      const rel = em.create(DepartmentUserRelation, { user, department });
      em.persist(rel);
    }
    await em.flush();

    return {
      success: true,
      updated: users.length,
      message: `成功调整${users.length}个用户到新部门`,
    };
  });

export default adjustUserDepartment;
