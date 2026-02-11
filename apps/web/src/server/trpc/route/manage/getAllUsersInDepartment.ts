import { EntityManager } from "@mikro-orm/core";
import { Department } from "src/server/db/entities/department";
import { DepartmentUserRelation } from "src/server/db/entities/departmentUserRelation";
import { User } from "src/server/db/entities/user";
import { libraryAdminAuthProcedure } from "src/server/trpc/procedure/base";
import { forkEntityManager } from "src/utils/getOrm";
import { z } from "zod";

import { getAllSubDeptIds, getDepartmentPath } from "./getAllusers";

export const GetDepartmentUsersInput = z.object({
  department: z.number().nullable().optional(),
  name: z.string().optional(),
  role: z.string().optional(),
  onlyUnassigned: z.boolean().optional(),
});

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
      enabled: z.number(),
    }),
  ),
  total: z.number(),
});

// 辅助函数：将用户对象转换为响应格式
function formatUser(user: User): any {
  return {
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
    enabled: user.enabled,
  };
}

// 辅助函数：检查用户是否匹配过滤条件
function matchesFilters(user: User, name?: string, role?: string): boolean {
  if (name) {
    const nameMatch = user.name.includes(name) || user.identity.includes(name);
    if (!nameMatch) return false;
  }

  if (role) {
    if (user.role !== role) return false;
  }

  return true;
}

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
    const { name, department, role, onlyUnassigned } = input;

    let users: any[] = [];

    // ✅ 情况0：没有选中部门，显示所有用户
    if (department === null || department === undefined) {
      const whereClause: any = { delete: false };

      if (name) {
        whereClause.$or = [
          { name: { $like: `%${name}%` } },
          { identity: { $like: `%${name}%` } },
        ];
      }

      if (role) {
        whereClause.role = role;
      }

      const allUsers = await em.find(User, whereClause, { populate: ["department.parent.parent"]});

      const userMap = new Map<number, any>();
      for (const user of allUsers) {
        if (!userMap.has(user.id)) {
          userMap.set(user.id, formatUser(user));
        }
      }
      users = Array.from(userMap.values());

    } else if (onlyUnassigned && typeof department === "number") {
      // ✅ 情况1：只查该部门直属的用户（包括主部门和附加部门）

      const userMap = new Map<number, any>();

      // 1. 查询主部门为该部门的用户
      const directUsers = await em.find(
        User,
        {
          department: { id: department },
          delete: false,
        },
        { populate: ["department.parent.parent"]},
      );

      // 2. 查询附加部门包含该部门的用户 - 先获取用户ID，再单独查询用户
      const relationRecords = await em.find(
        DepartmentUserRelation,
        {
          department: { id: department },
        },
      );

      const userIds = relationRecords.map((rel) => rel.user.id);
      const relationUsers = userIds.length > 0
        ? await em.find(
          User,
          {
            id: { $in: userIds },
            delete: false,
          },
          { populate: ["department.parent.parent"]},
        )
        : [];

      // 添加来自 user.department 的用户
      directUsers.forEach((user) => {
        if (matchesFilters(user, name, role)) {
          userMap.set(user.id, formatUser(user));
        }
      });

      // 添加来自 department_user_relation 的用户
      relationUsers.forEach((user) => {
        if (matchesFilters(user, name, role)) {
          userMap.set(user.id, formatUser(user));
        }
      });

      users = Array.from(userMap.values());

    } else if (typeof department === "number") {
      // ✅ 情况2：正常部门查询 - 查询该部门及其所有子部门下的用户

      // 获取该部门及所有子部门的 ID
      const deptIds = await getAllSubDeptIds(em, department);

      const userMap = new Map<number, any>();

      // 从 user.department 查询（主部门）
      const directUsers = await em.find(
        User,
        {
          department: { id: { $in: deptIds } },
          delete: false,
        },
        { populate: ["department"]},
      );

      // 从 department_user_relation 查询（附加部门）- 先获取用户ID，再单独查询用户
      const relationRecords = await em.find(
        DepartmentUserRelation,
        {
          department: { id: { $in: deptIds } },
        },
      );

      const userIds = relationRecords.map((rel) => rel.user.id);
      const relationUsers = userIds.length > 0
        ? await em.find(
          User,
          {
            id: { $in: userIds },
            delete: false,
          },
          { populate: ["department"]},
        )
        : [];

      // 添加来自 user.department 的用户
      directUsers.forEach((user) => {
        if (matchesFilters(user, name, role)) {
          userMap.set(user.id, formatUser(user));
        }
      });

      // 添加来自 department_user_relation 的用户
      relationUsers.forEach((user) => {
        if (matchesFilters(user, name, role)) {
          userMap.set(user.id, formatUser(user));
        }
      });

      users = Array.from(userMap.values());
    }

    return {
      data: users,
      total: users.length,
    };
  });

export default getAllUsersInDepartment;
