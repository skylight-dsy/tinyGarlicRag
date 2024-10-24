import { EntityManager } from "@mikro-orm/core";
import { TRPCError } from "@trpc/server";
import { Agreement } from "src/server/db/entities/protocol"; // 引入协议实体
import { User } from "src/server/db/entities/user"; // 引入用户实体
import { UserAgreement } from "src/server/db/entities/userAgreement"; // 引入用户协议签署实体
import { authProcedure } from "src/server/trpc/procedure/base";
import { forkEntityManager } from "src/utils/get-orm";
import { z } from "zod";

// 定义输入模式
export const GetUserAgreementsSchema = z.object({
  userIdOrName: z.string().nullable().optional(), // 用户ID或姓名模糊查询
  agreementName: z.string().nullable().optional(), // 协议名称模糊查询
  signStatus: z.boolean().nullable().optional(), // 签署状态
  startTime: z.date().nullable().optional(), // 开始时间
  endTime: z.date().nullable().optional(), // 结束时间
  page: z.number().min(1).default(1), // 当前页码，默认为1
  pageSize: z.number().min(1).max(100).default(10), // 每页大小，默认为10
});

// 定义响应模式
export const GetUserAgreementsResponseSchema = z.object({
  userAgreements: z.array(
    z.object({
      id: z.number(),
      userName: z.string(), // 返回用户名称
      agreementName: z.string(), // 返回协议名称
      signTime: z.date(),
      isAgreed: z.boolean(), // 是否同意
    }),
  ),
  total: z.number(), // 符合条件的总数
  page: z.number(), // 当前页码
  pageSize: z.number(), // 每页大小
});

// 创建查询用户协议签署情况的后端路由
export const getUserAgreements = authProcedure
  .meta({
    openapi: {
      method: "GET",
      path: "/agreement/list",
      tags: ["user-agreement"],
      summary: "查询用户协议签署情况",
    },
  })
  .input(GetUserAgreementsSchema)
  .output(GetUserAgreementsResponseSchema)
  .query(async ({ input, ctx }) => {
    const em: EntityManager = await forkEntityManager();

    // 查询当前用户的角色，确保是 ADMIN
    const currentUser = await em.findOne(User, { id: ctx.user?.id });

    if (!currentUser) {
      throw new TRPCError({ code: "NOT_FOUND", message: "用户未找到" });
    }

    if (currentUser.role !== "ADMIN") {
      throw new TRPCError({ code: "FORBIDDEN", message: "权限不足，无法访问该资源" });
    }

    // 初始化查询条件
    const where: Record<string, any> = {};

    // 模糊匹配用户ID或姓名
    if (input.userIdOrName) {
      const userWhere = [
        { id: { $like: `%${input.userIdOrName}%` } }, // 匹配ID
        { name: { $like: `%${input.userIdOrName}%` } }, // 匹配姓名
      ];

      const users = await em.find(User, userWhere);
      if (users.length > 0) {
        const userIds = users.map((user) => user.id);
        where.user = { id: { $in: userIds } }; // 将用户ID列表作为查询条件
      } else {
        return {
          userAgreements: [],
          total: 0,
          page: input.page,
          pageSize: input.pageSize,
        };
      }
    }

    // 模糊匹配协议名称
    if (input.agreementName) {
      const agreements = await em.find(Agreement, {
        name: { $like: `%${input.agreementName}%` },
      });
      if (agreements.length > 0) {
        const agreementIds = agreements.map((agreement) => agreement.id);
        where.agreement = { id: { $in: agreementIds } }; // 将协议ID列表作为查询条件
      } else {
        return {
          userAgreements: [],
          total: 0,
          page: input.page,
          pageSize: input.pageSize,
        };
      }
    }

    // 过滤签署状态
    if (input.signStatus !== null && input.signStatus !== undefined) {
      where.isAgreed = input.signStatus;
    }

    // 根据签署时间段查询，确保时间为空时不过滤
    if (input.startTime || input.endTime) {
      where.signTime = {};
      if (input.startTime) {
        where.signTime.$gte = input.startTime;
      }
      if (input.endTime) {
        where.signTime.$lte = input.endTime;
      }
    }

    // 分页查询
    const [userAgreements, total] = await em.findAndCount(
      UserAgreement,
      where,
      {
        limit: input.pageSize,
        offset: (input.page - 1) * input.pageSize,
        orderBy: { signTime: "DESC" }, // 按签署时间倒序排序
        populate: ["user", "agreement"], // 关联查询用户和协议
      },
    );

    // 返回分页结果，替换用户ID和协议ID为名称
    return {
      userAgreements: userAgreements.map((ua) => ({
        id: ua.id,
        userName: ua.user.name, // 返回用户名称
        agreementName: ua.agreement.name, // 返回协议名称
        signTime: ua.signTime,
        isAgreed: ua.isAgreed,
      })),
      total,
      page: input.page,
      pageSize: input.pageSize,
    };
  });
