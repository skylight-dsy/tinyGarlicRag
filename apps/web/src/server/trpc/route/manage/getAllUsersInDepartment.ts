import { EntityManager } from "@mikro-orm/core";
import { Department } from "src/server/db/entities/department";
import { DepartmentUserRelation } from "src/server/db/entities/departmentUserRelation";
import { libraryAdminAuthProcedure } from "src/server/trpc/procedure/base";
import { forkEntityManager } from "src/utils/getOrm";
import { z } from "zod";

import { getAllSubDeptIds, getDepartmentPath } from "./getAllusers";

// 输入模式：仅支持单个部门ID
export const GetDepartmentUsersInput = z.object({
  department: z.number().optional(),
  name: z.string().optional(),
  role: z.string().optional(),
  onlyUnassigned: z.boolean().optional(), // 是否只查询未分配部门的用户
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
      enabled: z.boolean(),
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
    const { name, department, role, onlyUnassigned } = input;

    const whereClause: any = {};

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

    // 情况1：只查未分配部门
    if (onlyUnassigned && typeof department === "number") {
      // 1. 查 department=二级部门id 的所有用户
      const secondLevelRelations = await em.find(
        DepartmentUserRelation,
        {
          department: department,
          user: whereClause,
        },
        { populate: ["user", "department"]},
      );

      // 2. 查 department=所有三级部门id 的所有用户
      // 获取所有三级部门id
      const subDepts = await em.find(Department, { parent: department });
      const thirdLevelIds: number[] = [];
      for (const subDept of subDepts) {
        const thirdLevel = await em.find(Department, { parent: subDept.id });
        thirdLevelIds.push(...thirdLevel.map((d) => d.id));
      }

      let thirdLevelUserIds: number[] = [];
      if (thirdLevelIds.length > 0) {
        const thirdLevelRelations = await em.find(
          DepartmentUserRelation,
          {
            department: { $in: thirdLevelIds },
            user: whereClause,
          },
          { populate: ["user"]},
        );
        thirdLevelUserIds = thirdLevelRelations.map((rel) => rel.user?.id).filter(Boolean);
      }

      // 3. 筛选未分配到三级部门的用户
      users = secondLevelRelations
        .filter((rel) => rel.user && !thirdLevelUserIds.includes(rel.user.id))
        .map((rel) => {
          const user = rel.user;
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
        });

    } else if (typeof department === "number") {
      // 情况2：正常部门查询
      // 递归查所有子部门
      const deptIds = await getAllSubDeptIds(em, department);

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
        if (user && !user.delete && !userMap.has(user.id)) {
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

    } else {
      // 情况3：无部门查询
      const relations = await em.find(
        DepartmentUserRelation,
        {
          department: null,
          user: whereClause,
        },
        { populate: ["user", "department"]},
      );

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
