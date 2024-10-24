import { EntityManager } from "@mikro-orm/core";
import { TRPCError } from "@trpc/server";
import { Agreement } from "src/server/db/entities/protocol"; // 引入协议实体
import { UserAgreement } from "src/server/db/entities/userAgreement"; // 引入用户协议签署实体
import { authProcedure } from "src/server/trpc/procedure/base"; // 鉴权中间件
import { forkEntityManager } from "src/utils/get-orm"; // 获取 EntityManager
import { z } from "zod";

// 定义返回的协议对象结构
export const ActiveAgreementResponseSchema = z.array(
  z.object({
    id: z.number(), // 协议ID
    name: z.string(), // 协议标题
    agreementContent: z.string(), // 协议内容
  }),
);

// 定义查询协议的后端路由
export const getActiveAgreements = authProcedure
  .meta({
    openapi: {
      method: "GET",
      path: "/agreements/active",
      tags: ["agreement"],
      summary: "查询当前生效且未过期的协议",
    },
  })
  .output(ActiveAgreementResponseSchema)
  .query(async ({ ctx }) => {
    const em: EntityManager = await forkEntityManager();
    const currentTime = new Date();

    // 获取用户ID
    const userId = ctx.user?.id;
    if (!userId) {
      throw new TRPCError({ code: "UNAUTHORIZED", message: "未登录或用户信息缺失" });
    }

    // 查询当前系统时间生效且未到过期时间且 isActive 为 true 的协议
    const agreements = await em.find(Agreement, {
      isActive: true,
      createTime: { $lte: currentTime }, // 当前时间在创建时间之后
      $or: [
        { expireTime: { $gte: currentTime } }, // 当前时间在失效时间之前
        { expireTime: null }, // 永久有效协议
      ],
    });

    // 如果没有符合条件的协议，返回空数组
    if (!agreements || agreements.length === 0) {
      return [];
    }

    // 查询用户已签署的协议
    const userAgreements = await em.find(UserAgreement, {
      user: { id: userId },
      isAgreed: true,
    });

    // 获取用户已签署协议的 ID
    const signedAgreementIds = userAgreements.map((userAgreement) => userAgreement.agreement.id);

    // 过滤出用户尚未签署的协议
    const unsignedAgreements = agreements.filter((agreement) => !signedAgreementIds.includes(agreement.id));

    // 返回用户尚未签署的协议
    return unsignedAgreements.map((agreement) => ({
      id: agreement.id,
      name: agreement.name,
      agreementContent: agreement.agreementContent,
    }));
  });
