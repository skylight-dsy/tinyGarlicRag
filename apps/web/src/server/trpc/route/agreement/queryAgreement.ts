import { EntityManager } from "@mikro-orm/core";
import { TRPCError } from "@trpc/server";
import { Agreement } from "src/server/db/entities/protocol"; // 引入协议实体
import { User } from "src/server/db/entities/user"; // 引入用户实体
import { authProcedure } from "src/server/trpc/procedure/base";
import { forkEntityManager } from "src/utils/get-orm";
import { z } from "zod";

// 定义输入模式
export const GetAgreementsSchema = z.object({
  userIdOrName: z.string().nullable().optional(), // 用户ID或姓名（模糊查询）
  startTime: z.date().nullable().optional(), // 开始时间
  endTime: z.date().nullable().optional(), // 结束时间
  page: z.number().min(1).default(1), // 当前页码，默认为1
  pageSize: z.number().min(1).max(100).default(10), // 每页大小，默认为10
});

// 定义响应模式
export const GetAgreementsResponseSchema = z.object({
  agreements: z.array(
    z.object({
      id: z.number(),
      agreementContent: z.string(),
      name: z.string(),
      createTime: z.date(),
      expireTime: z.union([z.null(), z.date(),z.undefined()]),
      userName: z.string(), // 返回用户的名称
      isActive:z.boolean(),
    }),
  ),
  total: z.number(), // 符合条件的协议总数
  page: z.number(), // 当前页码
  pageSize: z.number(), // 每页大小
});

// 创建查询协议的后端路由
export const getAgreements = authProcedure
  .meta({
    openapi: {
      method: "GET",
      path: "/agreement/list",
      tags: ["agreement"],
      summary: "查询协议数据",
    },
  })
  .input(GetAgreementsSchema)
  .output(GetAgreementsResponseSchema)
  .query(async ({ input, ctx }) => {
    const em: EntityManager = await forkEntityManager();

    // 查询当前用户的角色
    const currentUser = await em.findOne(User, { id: ctx.user?.id });

    // 验证当前用户是否存在并且角色为 ADMIN
    if (!currentUser) {
      throw new TRPCError({ code: "NOT_FOUND", message: "用户未找到" });
    }

    if (currentUser.role !== "ADMIN") {
      throw new TRPCError({ code: "FORBIDDEN", message: "权限不足，无法访问该资源" });
    }

    // 初始化查询条件
    const where: Record<string, any> = {};

    // 根据传入的 userIdOrName 模糊查询用户的ID或名称
    if (input.userIdOrName) {
      const userWhere = [
        { id: { $like: `%${input.userIdOrName}%` } }, // 模糊匹配 ID
        { name: { $like: `%${input.userIdOrName}%` } }, // 模糊匹配名称
      ];

      const users = await em.find(User, userWhere);
      if (users.length > 0) {
        const userIds = users.map((user) => user.id);
        where.user = { id: { $in: userIds } }; // 将用户ID列表作为查询条件
      } else {
        return {
          agreements: [],
          total: 0,
          page: input.page,
          pageSize: input.pageSize,
        };
      }
    }

    // 如果有开始时间，添加到查询条件
    if (input.startTime) {
      where.createTime = { $gte: input.startTime };
    }

    // 如果有结束时间，添加到查询条件
    if (input.endTime) {
      where.createTime = where.createTime
        ? { ...where.createTime, $lte: input.endTime }
        : { $lte: input.endTime };
    }

    // 分页处理
    const [agreements, total] = await em.findAndCount(
      Agreement,
      where,
      {
        limit: input.pageSize,
        offset: (input.page - 1) * input.pageSize,
        orderBy: { createTime: "DESC" }, // 按创建时间倒序排序
        populate: ["user"], // 关联查询用户
      },
    );

    // 返回分页结果，并将 userName 一起返回
    return {
      agreements: agreements.map((agreement) => ({
        id: agreement.id,
        agreementContent: agreement.agreementContent,
        name: agreement.name,
        createTime: agreement.createTime,
        expireTime: agreement.expireTime,
        userName: agreement.user.name, // 返回用户名称
        isActive: agreement.isActive,
      })),
      total,
      page: input.page,
      pageSize: input.pageSize,
    };
  });
