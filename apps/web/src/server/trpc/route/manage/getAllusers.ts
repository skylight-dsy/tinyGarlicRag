import { EntityManager } from "@mikro-orm/core";
import { TRPCError } from "@trpc/server";
import { User } from "src/server/db/entities/user";
import { authProcedure } from "src/server/trpc/procedure/base";
import { forkEntityManager } from "src/utils/get-orm";
import { z } from "zod";

// 定义用户分页查询的输入模式
export const QueryUsersInput = z.object({
  page: z.number().min(1).default(1), // 页码，最小值为1，默认值为1
  limit: z.number().min(1).max(100).default(10), // 每页条数，最小值为1，最大值为100，默认值为10
  search: z.string().optional(), // 可选的搜索字段，用于模糊匹配用户名
});

// 定义用户分页查询的输出模式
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
    }),
  ),
  total: z.number(), // 总用户数
  page: z.number(), // 当前页码
  limit: z.number(), // 每页条数
  totalPages: z.number(), // 总页数
});

// 创建用户分页查询的路由器
export const userRouter = authProcedure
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
  .query(async ({ input, ctx: { user } }) => {
    const em: EntityManager = await forkEntityManager();

    // 验证用户是否存在
    const foundUser = await em.findOne(User, { id: user?.id });
    if (!foundUser) {
      throw new TRPCError({ code: "NOT_FOUND", message: "用户未找到" });
    }

    // 检查用户是否具有 ADMIN 权限
    if (foundUser.role !== "ADMIN") {
      throw new TRPCError({ code: "FORBIDDEN", message: "没有权限访问该资源" });
    }

    const { page, limit, search } = input;

    try {
      // 构造查询条件，添加 delete: false 过滤条件
      const whereClause = search
        ? { identity: { $like: `%${search}%` }, delete: false }
        : { delete: false }; // 确保只查询未被标记为删除的用户

      // 计算符合条件的总用户数
      const total = await em.count(User, whereClause);

      // 查询用户信息，进行分页
      const users = await em.find(
        User,
        whereClause,
        {
          limit,
          offset: (page - 1) * limit,
          orderBy: { createTime: "DESC" }, // 根据创建时间降序排列
        },
      );

      // 计算总页数
      const totalPages = Math.ceil(total / limit);

      // 返回分页数据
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
          department: user.department,
        })),
        total,
        page,
        limit,
        totalPages,
      };
    } catch (error) {
      throw new TRPCError({
        code: "INTERNAL_SERVER_ERROR",
        message: "An error occurred while querying users",
      });
    }
  });
