import { EntityManager } from "@mikro-orm/core";
import { DepartmentUserRelation } from "src/server/db/entities/departmentUserRelation";
import { libraryAdminAuthProcedure } from "src/server/trpc/procedure/base";
import { forkEntityManager } from "src/utils/getOrm";
import { z } from "zod";

import { getAllSubDeptIds, getDepartmentPath } from "./getAllusers";

// 输入模式：仅支持单个部门ID
export const GetDepartmentUsersInput = z.object({
  department: z.number().optional(),
  name: z.string().optional(),
});

// 输出模式：根据 QueryUsersResponseSchema
export const QueryUsersResponseSchema = z.object({
  data: z.array(
    z.object({
      id: z.number(),
      identity: z.string(),
      name: z.string(),
      role: z.string(),
      createTime: z.optional(z.date()),
      updateTime: z.optional(z.date()),
      email: z.optional(z.string()),
      phone: z.optional(z.string()),
      department: z.optional(z.string()),
      title: z.optional(z.string()),
      remark: z.optional(z.string()),
    }),
  ),
  total: z.number(),
});

// 路由
export const getAllUsersInDepartment = libraryAdminAuthProcedure
  .meta({
    openapi: {
      method: "GET",
      path: "/departments/get-users",
      tags: ["departments"],
      summary: "获取部门下所有用户",
    },
  })
  .input(GetDepartmentUsersInput)
  .output(QueryUsersResponseSchema)
  .query(async ({ input }) => {
    const em: EntityManager = await forkEntityManager();
    const { name, department } = input;

    const whereClause: any = {};

    if (name) {
      whereClause.$or = [
        { name: { $like: `%${name}%` } },
        { identity: { $like: `%${name}%` } },
      ];
    }

    // 递归查所有子部门
    let deptIds: number[] = [];
    if (typeof department === "number") {
      deptIds = await getAllSubDeptIds(em, department);
    }

    // 查找该部门的所有用户映射
    const relations = await em.find(
      DepartmentUserRelation,
      {
        department: { $in: deptIds },
        user: whereClause,
      },
      { populate: ["user", "department"]},
    );

    // 提取用户信息并根据 user.id 去重
    const userMap = new Map<number, any>();
    relations.forEach((rel) => {
      const user = rel.user;
      if (user && !userMap.has(user.id)) {
        userMap.set(user.id, {
          id: user.id,
          identity: user.identity,
          name: user.name,
          role: user.role,
          createTime: user.createTime,
          updateTime: user.updateTime,
          email: user.email,
          phone: user.phone,
          department: getDepartmentPath(user.department),
          title: user.title,
          remark: user.remark,
        });
      }
    });
    const users = Array.from(userMap.values());

    return {
      data: users,
      total: users.length,
    };
  });

export default getAllUsersInDepartment;
