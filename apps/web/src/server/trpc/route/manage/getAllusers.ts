import { EntityManager } from "@mikro-orm/core";
import { TRPCError } from "@trpc/server";
import { Department } from "src/server/db/entities/department";
import { User } from "src/server/db/entities/user";
import { libraryAdminAuthProcedure } from "src/server/trpc/procedure/base";
import { forkEntityManager } from "src/utils/getOrm";
import { z } from "zod";

// 输入模式
export const QueryUsersInput = z.object({
  page: z.number().min(1).optional(),
  pageSize: z.number().min(1).max(100).optional(),
  identity: z.string().optional(),
  name: z.string().optional(),
  role: z.string().optional(),
  department: z.number().optional(),
});

// 输出模式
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
  page: z.number().optional(),
  pageSize: z.number().optional(),
  totalPages: z.number().optional(),
});

export type QueryUsersResponse = z.infer<typeof QueryUsersResponseSchema>;
export type QueryUser = QueryUsersResponse["data"][number];

// 自动递归获取部门路径
export function getDepartmentPath(department?: { name: string; parent?: any }): string | undefined {
  if (!department) return undefined;
  const names: string[] = [];
  let current = department;
  while (current) {
    names.unshift(current.name);
    current = current.parent;
  }
  return names.join("/");
}

// 递归获取所有子部门id（包含自身），类型安全
export async function getAllSubDeptIds(em: EntityManager, departmentId: number): Promise<number[]> {
  const depts = await em.find(Department, {}, { populate: ["parent"]});
  const map = new Map<number, Department[]>();
  depts.forEach((dep) => {
    const pid = dep.parent?.id;
    if (pid !== undefined && pid !== null) {
      if (!map.has(pid)) map.set(pid, []);
      map.get(pid)!.push(dep);
    }
  });
  const result: number[] = [];
  function dfs(id: number) {
    result.push(id);
    (map.get(id) || []).forEach((child) => dfs(child.id));
  }
  dfs(departmentId);
  return result;
}

export const userRouter = libraryAdminAuthProcedure
  .meta({
    openapi: {
      method: "GET",
      path: "/users/query",
      tags: ["users"],
      summary: "查询所有用户信息，支持分页和模糊搜索",
    },
  })
  .input(QueryUsersInput)
  .output(QueryUsersResponseSchema)
  .query(async ({ input }) => {
    const em: EntityManager = await forkEntityManager();

    const { page, pageSize, identity, name, role, department } = input;

    try {
      const whereClause: Record<string, any> = { delete: false };

      // 只要 name 或 identity 有值，都用 name 做模糊查 name 和 identity 字段
      const keyword = name || identity;
      if (keyword) {
        whereClause.$or = [
          { name: { $like: `%${keyword}%` } },
          { identity: { $like: `%${keyword}%` } },
        ];
      }

      if (role) whereClause.role = role;

      // 递归查所有子部门
      if (typeof department === "number") {
        const deptIds = await getAllSubDeptIds(em, department);
        whereClause.department = { $in: deptIds };
      }

      // 总数
      const total = await em.count(User, whereClause);

      // 查询参数：如果没分页参数，则查全部
      const findOptions: any = {
        orderBy: { createTime: "DESC" },
        populate: ["department"],
      };
      if (page && pageSize) {
        findOptions.limit = pageSize;
        findOptions.offset = (page - 1) * pageSize;
      }

      const users = await em.find(User, whereClause, findOptions);

      const totalPages = pageSize ? Math.ceil(total / pageSize) : undefined;

      return {
        data: users.map((user) => ({
          id: user.id,
          name: user.name,
          identity: user.identity,
          role: user.role,
          createTime: user.createTime,
          updateTime: user.updateTime,
          email: user.email,
          phone: user.phone,
          department: getDepartmentPath(user.department),
          title: user.title,
          remark: user.remark,
        })),
        total,
        ...(page && { page }),
        ...(pageSize && { pageSize }),
        ...(totalPages && { totalPages }),
      };
    } catch (error) {
      throw new TRPCError({
        code: "INTERNAL_SERVER_ERROR",
        message: "An error occurred while querying users" + (error instanceof Error ? `: ${error.message}` : ""),
      });
    }
  });
