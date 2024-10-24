import { EntityManager } from "@mikro-orm/core";
import { TRPCError } from "@trpc/server";
import { Agreement } from "src/server/db/entities/protocol"; // 引入协议实体
import { User } from "src/server/db/entities/user"; // 引入用户实体
import { UserAgreement } from "src/server/db/entities/userAgreement"; // 引入用户协议签署实体
import { authProcedure } from "src/server/trpc/procedure/base";
import { forkEntityManager } from "src/utils/get-orm";
import { z } from "zod";

// 定义返回模式
export const GetUserAgreementsStatusResponseSchema = z.object({
  allAgreementsValid: z.boolean(), // 所有协议是否有效
});

// 创建查询用户签署协议并判断是否全部有效的后端路由
export const getUserAgreementsStatus = authProcedure
  .meta({
    openapi: {
      method: "GET",
      path: "/user-agreements/status",
      tags: ["user-agreement"],
      summary: "查询用户签署的协议是否全部有效",
    },
  })
  .output(GetUserAgreementsStatusResponseSchema)
  .query(async ({ ctx }) => {
    const em: EntityManager = await forkEntityManager();
    const currentTime = new Date();

    // 从 cookies 中获取 userId
    if (!ctx.user?.id) {
      throw new TRPCError({ code: "UNAUTHORIZED", message: "未登录或用户信息缺失" });
    }

    // 查找用户是否存在
    const user = await em.findOne(User, { id: ctx.user.id });
    if (!user) {
      throw new TRPCError({ code: "NOT_FOUND", message: "用户未找到" });
    }

    // 查询用户签署的所有协议
    const userAgreements = await em.find(UserAgreement, { user: user,isAgreed:true });

    // 获取用户签署协议的协议ID
    const signedAgreementIds = userAgreements.map((userAgreement) => userAgreement.agreement.id);

    // 查询当前系统时间内生效且 isActive 为 true 的协议
    const validAgreements = await em.find(Agreement, {
      isActive: true,
      createTime: { $lte: currentTime }, // 当前时间大于等于协议的创建时间
      $or: [
        { expireTime: { $gte: currentTime } }, // 协议未过期
        { expireTime: null }, // 协议永久有效
      ],
    });

    if (validAgreements.length == 0) {
      return { allAgreementsValid: true };
    }

    // 获取所有有效协议的 ID
    const validAgreementIds = validAgreements.map((agreement) => agreement.id);

    // 检查 signedAgreementIds 是否包含所有 validAgreementIds
    const allAgreementsValid = validAgreementIds.every((validId) => signedAgreementIds.includes(validId));

    // 返回是否所有协议都有效
    return { allAgreementsValid };
  });
