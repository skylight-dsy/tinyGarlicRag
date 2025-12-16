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

    const whereClause: any = {
      delete: false, // ✅ 始终过滤已删除用户
    };

    if (name) {
      whereClause.$or = [
        { name: { $like: `%${name}%` } },
        { identity: { $like: `%${name}%` } },
      ];
    }

    if (role) {
      whereClause.role = role;
    }

    let users: any[] = [];

    // ✅ 情况0：没有选中部门，显示所有用户
    if (department === null || department === undefined) {
      const allUsers = await em.find(User, whereClause);

      const userMap = new Map<number, any>();
      for (const user of allUsers) {
        if (!userMap.has(user.id)) {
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
            enabled: user.enabled,
          });
        }
      }
      users = Array.from(userMap.values());

    } else if (onlyUnassigned && typeof department === "number") {
      // ✅ 情况1：只查该部门直属的用户（不包括其他部门的用户）

      // 1. 查询主部门为该部门的用户
      const directUsers = await em.find(
        User,
        {
          department: { id: department },
          ...whereClause,
        },
      );

      // 2. 查询附加部门包含该部门的用户
      const relationUsers = await em.find(
        DepartmentUserRelation,
        {
          department: { id: department },
        },
        { populate: ["user"]},
      );

      const userMap = new Map<number, any>();

      // 添加来自 user.department 的用户
      directUsers.forEach((user) => {
        if (!userMap.has(user.id)) {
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
            enabled: user.enabled,
          });
        }
      });

      // 添加来自 department_user_relation 的用户
      relationUsers.forEach((rel) => {
        const user = rel.user;
        if (user && user.delete === false && !userMap.has(user.id)) {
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
            enabled: user.enabled,
          });
        }
      });

      users = Array.from(userMap.values());

    } else if (typeof department === "number") {
      // ✅ 情况2：正常部门查询 - 查询该部门及其所有子部门下的用户

      // 获取该部门及所有子部门的 ID
      const deptIds = await getAllSubDeptIds(em, department);

      // 从 user.department 查询
      const directUsers = await em.find(
        User,
        {
          department: { id: { $in: deptIds } },
          ...whereClause,
        },
      );

      // 从 department_user_relation 查询
      const relationUsers = await em.find(
        DepartmentUserRelation,
        {
          department: { id: { $in: deptIds } },
        },
        { populate: ["user"]},
      );

      const userMap = new Map<number, any>();

      // 添加来自 user.department 的用户
      directUsers.forEach((user) => {
        if (!userMap.has(user.id)) {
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
            enabled: user.enabled,
          });
        }
      });

      // 添加来自 department_user_relation 的用户
      relationUsers.forEach((rel) => {
        const user = rel.user;
        if (user && user.delete === false && !userMap.has(user.id)) {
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
            enabled: user.enabled,
          });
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
