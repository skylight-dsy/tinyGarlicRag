import { EntityManager } from "@mikro-orm/core";
import { TRPCError } from "@trpc/server";
import { Agreement } from "src/server/db/entities/protocol"; // 引入协议实体
import { User } from "src/server/db/entities/user"; // 引入用户实体
import { authProcedure } from "src/server/trpc/procedure/base";
import { forkEntityManager } from "src/utils/get-orm";
import { z } from "zod";

// 定义输入模式
export const UpdateAgreementStatusSchema = z.object({
  agreementId: z.number(), // 协议ID
  isActive: z.boolean(), // 新的状态
});

// 定义响应模式
export const UpdateAgreementStatusResponseSchema = z.object({
  status: z.string(),
  message: z.string(),
});

// 创建修改协议状态的后端路由
export const updateAgreementStatus = authProcedure
  .meta({
    openapi: {
      method: "POST",
      path: "/agreement/update-status",
      tags: ["agreement"],
      summary: "更新协议状态",
    },
  })
  .input(UpdateAgreementStatusSchema)
  .output(UpdateAgreementStatusResponseSchema)
  .mutation(async ({ input, ctx }) => {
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

    // 查找协议是否存在
    const agreement = await em.findOne(Agreement, { id: input.agreementId });
    if (!agreement) {
      throw new TRPCError({ code: "NOT_FOUND", message: "协议未找到" });
    }

    // 更新协议的状态
    agreement.isActive = input.isActive;

    // 保存更新
    await em.persistAndFlush(agreement);

    return {
      status: "success",
      message: `协议状态已更新为: ${input.isActive ? "生效" : "未生效"}`,
    };
  });
