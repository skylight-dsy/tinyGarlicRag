import { EntityManager } from "@mikro-orm/core";
import { TRPCError } from "@trpc/server";
import { Department } from "src/server/db/entities/department";
import { DepartmentUserRelation } from "src/server/db/entities/departmentUserRelation";
import { User } from "src/server/db/entities/user";
import { libraryAdminAuthProcedure } from "src/server/trpc/procedure/base";
import { forkEntityManager } from "src/utils/getOrm";
import { z } from "zod";

// 1. schema 增加 userCount 字段
export const DepartmentTreeNodeSchema = z.object({
  id: z.number(),
  name: z.string(),
  key: z.string(),
  title: z.string(),
  parentId: z.number().nullable(),
  userCount: z.number().optional(),
  children: z.array(z.lazy(() => DepartmentTreeNodeSchema)).optional(),
});

export const DepartmentTreeResponseSchema = z.array(DepartmentTreeNodeSchema);

// 2. 构造树结构（递归userCount）
function buildDeptTreeLimitLevel(
  depts: Department[],
  userCountMap: Map<number, number>,
  maxLevel?: number,
): any[] {
  const id2node = new Map<number, any>();
  depts.forEach((dep) => {
    id2node.set(dep.id, {
      id: dep.id,
      name: dep.name,
      key: String(dep.id),
      title: dep.path,
      parentId: dep.parent?.id ?? null,
      userCount: 0, // 初始化为0
      children: [],
    });
  });

  // 构造树
  const roots: any[] = [];
  id2node.forEach((node) => {
    if (node.parentId && id2node.has(node.parentId)) {
      id2node.get(node.parentId).children.push(node);
    } else {
      roots.push(node);
    }
  });

  // 递归统计所有部门的用户数（包括子部门）
  function calcUserCount(node: any): number {
    // 当前部门直属用户数
    const selfCount = userCountMap.get(node.id) || 0;
    // 子部门用户数
    let childrenCount = 0;
    if (node.children && node.children.length > 0) {
      childrenCount = node.children.map(calcUserCount).reduce((a, b) => a + b, 0);
    }
    node.userCount = selfCount + childrenCount;
    return node.userCount;
  }
  roots.forEach(calcUserCount);

  // 按层级裁剪
  function trimLevel(nodes: any[], level: number) {
    if (!maxLevel || level < maxLevel) {
      nodes.forEach((node) => {
        if (node.children) {
          trimLevel(node.children, level + 1);
          if (node.children.length === 0) delete node.children;
        }
      });
    } else {
      nodes.forEach((node) => {
        if (node.children) delete node.children;
      });
    }
  }
  trimLevel(roots, 1);

  return roots;
}

// 路由
export const departmentTreeRouter = libraryAdminAuthProcedure
  .meta({
    openapi: {
      method: "GET",
      path: "/departments/tree",
      tags: ["departments"],
      summary: "获取组织部门树",
    },
  })
  .input(
    z
      .object({
        level: z.number().min(1).optional(),
      })
      .optional(),
  )
  .output(DepartmentTreeResponseSchema)
  .query(async ({ input }) => {
    const em: EntityManager = await forkEntityManager();
    try {
      // ✅ 查全部部门
      const allDepts = await em.find(
        Department,
        {},
        { populate: ["parent"], orderBy: { id: "ASC" } },
      );

      // ✅ 查所有未删除用户（包含部门信息）
      const allUsers = await em.find(
        User,
        { delete: false },
        { populate: ["department"]}, // ✅ 使用 populate 获取关系
      );

      // ✅ 查所有未删除用户的部门-用户映射关系
      const allRelations = await em.find(
        DepartmentUserRelation,
        {
          user: { delete: false }, // ✅ 只查未删除用户的关系
        },
        { populate: ["user", "department"]},
      );

      // ✅ 统计每个部门下直属未删除用户数
      const userCountMap = new Map<number, number>();

      // 方式1：从 user.department 统计（主部门）
      for (const user of allUsers) {
        if (user.department && user.department.id) {
          const deptId = user.department.id;
          userCountMap.set(deptId, (userCountMap.get(deptId) || 0) + 1);
        }
      }

      // 方式2：从 department_user_relation 统计（附加部门）
      for (const rel of allRelations) {
        const deptId = rel.department.id;
        // ✅ 避免重复计数：只计算不在 user.department 中的用户
        const userInMainDept = allUsers.some(
          (u) => u.id === rel.user.id && u.department?.id === deptId,
        );
        if (!userInMainDept) {
          userCountMap.set(deptId, (userCountMap.get(deptId) || 0) + 1);
        }
      }

      const maxLevel = input?.level;
      const tree = buildDeptTreeLimitLevel(allDepts, userCountMap, maxLevel);
      return tree;
    } catch (error) {
      throw new TRPCError({
        code: "INTERNAL_SERVER_ERROR",
        message: "Failed to fetch department tree" + (error instanceof Error ? `: ${error.message}` : ""),
      });
    }
  });
