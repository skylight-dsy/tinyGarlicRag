import { EntityManager } from "@mikro-orm/core";
import { TRPCError } from "@trpc/server";
import { Agreement } from "src/server/db/entities/protocol"; // 引入协议实体
import { User } from "src/server/db/entities/user";
import { authProcedure } from "src/server/trpc/procedure/base";
import { forkEntityManager } from "src/utils/get-orm";
import { z } from "zod";

// 定义输入模式
export const PutAgreementSchema = z.object({
  agreementContent: z.string(), // 协议内容
  name: z.string(), // 协议名称
  expireTime:z.union([z.null(), z.date()]), // 协议失效时间，可选
});

// 定义响应模式
export const PutAgreementResponseSchema = z.object({
  status: z.string(),
  message: z.string(),
});

// 使用 authProcedure 创建路由
export const putAgreement = authProcedure
  .meta({
    openapi: {
      method: "POST",
      path: "/agreement/submit",
      tags: ["agreement"],
      summary: "提交协议数据",
    },
  })
  .input(PutAgreementSchema)
  .output(PutAgreementResponseSchema)
  .mutation(async ({ input, ctx: { user } }) => {
    const em: EntityManager = await forkEntityManager();

    // 验证用户是否存在
    const foundUser = await em.findOne(User, { id: user?.id });
    if (!foundUser) {
      throw new TRPCError({ code: "NOT_FOUND", message: "用户未找到" });
    }

    // 创建新的 Agreement 实例
    const newAgreement = new Agreement({
      user: foundUser,
      agreementContent: input.agreementContent,
      name: input.name,
      createTime: new Date(),
      expireTime: input.expireTime || null, // 设置协议失效时间，如果未提供则为 null
    });

    // 将协议数据保存到数据库
    await em.persistAndFlush(newAgreement);

    return {
      status: "success",
      message: "协议已成功提交",
    };
  });
