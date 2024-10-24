import { EntityManager } from "@mikro-orm/core";
import { TRPCError } from "@trpc/server";
import { Agreement } from "src/server/db/entities/protocol"; // 引入协议实体
import { User } from "src/server/db/entities/user"; // 引入用户实体
import { UserAgreement } from "src/server/db/entities/userAgreement"; // 引入用户协议签署实体
import { authProcedure } from "src/server/trpc/procedure/base";
import { forkEntityManager } from "src/utils/get-orm";
import { z } from "zod";

// 定义输入模式
export const SetUserAgreementSchema = z.object({
  agreementId: z.number(), // 协议ID
  isAgreed: z.boolean(), // 是否同意
});

// 定义返回模式
export const SetUserAgreementResponseSchema = z.object({
  status: z.string(),
  message: z.string(),
});

// 创建将用户签署信息存入数据库的后端路由
export const setUserAgreement = authProcedure
  .meta({
    openapi: {
      method: "POST",
      path: "/agreement/sign",
      tags: ["user-agreement"],
      summary: "存储用户协议签署信息",
    },
  })
  .input(SetUserAgreementSchema)
  .output(SetUserAgreementResponseSchema)
  .mutation(async ({ input, ctx }) => {
    const em: EntityManager = await forkEntityManager();

    // 从上下文中获取当前用户的身份（假设 ctx.user 已经包含从 cookie 或 token 中解析的 userId）
    const userId = ctx.user?.id;
    if (!userId) {
      throw new TRPCError({ code: "UNAUTHORIZED", message: "用户未登录" });
    }

    // 查询用户
    const user = await em.findOne(User, { id: userId });
    if (!user) {
      throw new TRPCError({ code: "NOT_FOUND", message: "用户未找到" });
    }

    // 查询协议
    const agreement = await em.findOne(Agreement, { id: input.agreementId });
    if (!agreement) {
      throw new TRPCError({ code: "NOT_FOUND", message: "协议未找到" });
    }

    // 检查用户是否已签署该协议
    const existingUserAgreement = await em.findOne(UserAgreement, {
      user: user,
      agreement: agreement,
    });

    if (existingUserAgreement) {
      // 如果已经签署，更新状态
      existingUserAgreement.isAgreed = input.isAgreed;
      existingUserAgreement.signTime = new Date(); // 更新签署时间
      await em.flush();
      return {
        status: "success",
        message: "协议签署信息已更新",
      };
    } else {
      // 如果没有签署过，则创建新的签署记录
      const userAgreement = new UserAgreement({
        user: user,
        agreement: agreement,
        isAgreed: input.isAgreed,
      });
      await em.persistAndFlush(userAgreement);

      return {
        status: "success",
        message: "协议签署信息已保存",
      };
    }
  });
