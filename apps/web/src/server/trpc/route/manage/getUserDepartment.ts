import { EntityManager } from "@mikro-orm/core";
import { TRPCError } from "@trpc/server";
import { DepartmentUserRelation } from "src/server/db/entities/departmentUserRelation";
import { User } from "src/server/db/entities/user";
import { libraryAdminAuthProcedure } from "src/server/trpc/procedure/base";
import { forkEntityManager } from "src/utils/getOrm";
import { z } from "zod";

// 输入模式：仅支持单个用户ID
export const GetUserDepartmentInput = z.object({
  userId: z.number(),
});

// 输出模式：返回部门名称数组
export const GetUserDepartmentResponse = z.object({
  departments: z.array(z.string()),
});

// 路由
export const getUserDepartment = libraryAdminAuthProcedure
  .meta({
    openapi: {
      method: "GET",
      path: "/users/get-department",
      tags: ["users"],
      summary: "获取用户所属所有部门名称",
    },
  })
  .input(GetUserDepartmentInput)
  .output(GetUserDepartmentResponse)
  .query(async ({ input }) => {
    const em: EntityManager = await forkEntityManager();
    const user = await em.findOne(User, { id: input.userId, delete: false });
    if (!user) {
      throw new TRPCError({ code: "NOT_FOUND", message: "用户不存在" });
    }

    // 查找该用户的所有部门映射
    const relations = await em.find(DepartmentUserRelation, { user }, { populate: ["department"]});

    // 提取部门名称
    const departments = relations.map((rel) => rel.department?.name).filter(Boolean);

    return {
      departments,
    };
  });

export default getUserDepartment;
