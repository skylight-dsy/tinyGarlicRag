import { EntityManager } from "@mikro-orm/core";
import { TRPCError } from "@trpc/server";
import { Role, User } from "src/server/db/entities/user";
import { adminAuthProcedure } from "src/server/trpc/procedure/base";
import { forkEntityManager } from "src/utils/getOrm";
import { z } from "zod";

// 输入模式：指定目标用户和要更改的字段
export const ChangeUserInfoInput = z.object({
  id: z.number().min(1), // 目标用户ID
  identity: z.string().min(1),
  name: z.string().min(1),
  phone: z.string().optional(),
  email: z.string().optional(),
  title: z.string().optional(),
  remark: z.string().optional(),
});

// 输出模式：返回更新后的用户数据
export const ChangeUserInfoResponse = z.object({
  id: z.number(),
  success: z.boolean(),
  message: z.string(),
});

// 创建更新用户信息的路由器
export const changeUserInfo = adminAuthProcedure
  .meta({
    openapi: {
      method: "POST",
      path: "/users/change-info",
      tags: ["users"],
      summary: "更改用户基本信息，仅限管理员操作",
    },
  })
  .input(ChangeUserInfoInput)
  .output(ChangeUserInfoResponse)
  .mutation(async ({ input, ctx: { user } }) => {
    const em: EntityManager = await forkEntityManager();

    // 验证当前用户是否存在
    const currentUser = await em.findOne(User, { id: user?.id });
    if (!currentUser) {
      throw new TRPCError({ code: "NOT_FOUND", message: "当前用户未找到" });
    }

    // 检查当前用户是否有 ADMIN 权限
    if (currentUser.role !== Role.ADMIN) {
      throw new TRPCError({ code: "FORBIDDEN", message: "没有权限进行此操作" });
    }

    const { id, identity, name, phone, email, title, remark } = input;

    // 验证目标用户是否存在
    const targetUser = await em.findOne(User, { id });
    if (!targetUser) {
      throw new TRPCError({ code: "NOT_FOUND", message: "目标用户未找到" });
    }

    try {
      // 更新目标用户信息
      targetUser.identity = identity;
      targetUser.name = name;
      targetUser.phone = phone;
      targetUser.email = email;
      targetUser.title = title;
      targetUser.remark = remark;
      targetUser.updateTime = new Date();
      await em.persistAndFlush(targetUser);

      // 返回更新后的用户数据
      return {
        id: targetUser.id,
        success: true,
        message: "用户信息更新成功",
      };
    } catch (error) {
      throw new TRPCError({
        code: "INTERNAL_SERVER_ERROR",
        message: "更新用户信息时发生错误",
      });
    }
  });
