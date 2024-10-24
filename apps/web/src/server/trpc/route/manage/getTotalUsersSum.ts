import { EntityManager } from "@mikro-orm/core";
import { TRPCError } from "@trpc/server";
import { Role,User } from "src/server/db/entities/user";
import { authProcedure } from "src/server/trpc/procedure/base"; // 使用 authProcedure
import { forkEntityManager } from "src/utils/get-orm";
import { z } from "zod";

// 定义返回的响应模式
export const UserStatisticsResponseSchema = z.object({
  totalUsers: z.number(), // 总账户数目
  totalUserRole: z.number(), // 总 User 角色的用户数目
  totalAdminRole: z.number(), // 总 Admin 角色的用户数目
  newTotalUsers: z.number(), // 在时间段内新增的总用户数目
  newUserRole: z.number(), // 在时间段内新增的 User 角色用户数目
  newAdminRole: z.number(), // 在时间段内新增的 Admin 角色用户数目
});

// 定义时间段参数输入模式
export const UserStatisticsInput = z.object({
  startTime: z.string().optional(), // 开始时间
  endTime: z.string().optional(), // 结束时间
});

// 使用 authProcedure 创建用于获取用户统计信息的路由器
export const userRouter = authProcedure
  .meta({
    openapi: {
      method: "GET",
      path: "/users/statistics",
      tags: ["users"],
      summary: "获取用户统计信息，包括总账户数目、User角色的用户数目、Admin角色的用户数目，及在指定时间段内新增的用户信息",
    },
  })
  .input(UserStatisticsInput)
  .output(UserStatisticsResponseSchema)
  .query(async ({ input, ctx }) => {
    const em: EntityManager = await forkEntityManager();

    // 验证用户是否存在
    const foundUser = await em.findOne(User, { id: ctx.user?.id });
    if (!foundUser) {
      throw new TRPCError({ code: "NOT_FOUND", message: "用户未找到" });
    }

    // 检查用户是否具有 ADMIN 权限
    if (foundUser.role !== Role.ADMIN) {
      throw new TRPCError({ code: "FORBIDDEN", message: "没有权限访问该资源" });
    }

    const { startTime, endTime } = input;

    try {
      // 查询总账户数目
      const totalUsers = await em.count(User);

      // 查询总 User 角色的用户数目
      const totalUserRole = await em.count(User, { role: Role.USER });

      // 查询总 Admin 角色的用户数目
      const totalAdminRole = await em.count(User, { role: Role.ADMIN });

      // 查询在指定时间段内新增的总用户数目
      const newTotalUsers = await em.count(User, {
        createTime: {
          $gte: startTime ? new Date(startTime) : new Date(0),
          $lte: endTime ? new Date(endTime) : new Date(),
        },
      });

      // 查询在指定时间段内新增的 User 角色用户数目
      const newUserRole = await em.count(User, {
        role: Role.USER,
        createTime: {
          $gte: startTime ? new Date(startTime) : new Date(0),
          $lte: endTime ? new Date(endTime) : new Date(),
        },
      });

      // 查询在指定时间段内新增的 Admin 角色用户数目
      const newAdminRole = await em.count(User, {
        role: Role.ADMIN,
        createTime: {
          $gte: startTime ? new Date(startTime) : new Date(0),
          $lte: endTime ? new Date(endTime) : new Date(),
        },
      });

      // 返回统计数据
      return {
        totalUsers,
        totalUserRole,
        totalAdminRole,
        newTotalUsers,
        newUserRole,
        newAdminRole,
      };
    } catch (error) {
      throw new TRPCError({
        code: "INTERNAL_SERVER_ERROR",
        message: "获取用户统计信息时发生错误",
      });
    }
  });
