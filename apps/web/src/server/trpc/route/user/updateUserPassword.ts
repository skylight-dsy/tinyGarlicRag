import { EntityManager } from "@mikro-orm/core";
import { TRPCError } from "@trpc/server";
import bcrypt from "bcryptjs";
import { User } from "src/server/db/entities/user";
import { adminAuthProcedure } from "src/server/trpc/procedure/base";
import { forkEntityManager } from "src/utils/getOrm";
import { z } from "zod";

// 输入模型：接收 userId 和新密码
export const UpdateUserPasswordInput = z.object({
  newPassword: z.string().min(6, "密码至少6位"), // 新密码
});

// 输出模型：返回成功与否的信息
export const UpdateUserPasswordResponse = z.object({
  success: z.boolean(),
  message: z.string(),
});

// 后端函数：更新用户密码
export const updateUserPassword = adminAuthProcedure
  .meta({
    openapi: {
      method: "POST",
      path: "/user/update-password",
      tags: ["user"],
      summary: "修改用户密码",
    },
  })
  .input(UpdateUserPasswordInput)
  .output(UpdateUserPasswordResponse)
  .mutation(async ({ input, ctx:{ user } }) => {
    const em: EntityManager = await forkEntityManager();

    // 查找要更新的用户
    const userToUpdate = await em.findOne(User, { id: user?.id });
    if (!userToUpdate) {
      throw new TRPCError({ code: "NOT_FOUND", message: "用户未找到" });
    }

    // 校验新密码
    if (!input.newPassword || input.newPassword.trim().length < 6) {
      throw new TRPCError({ code: "BAD_REQUEST", message: "新密码不能为空且至少6位" });
    }

    // 判断新密码是否和原密码一致
    const isSame = await bcrypt.compare(input.newPassword.trim(), userToUpdate.password);
    if (isSame) {
      throw new TRPCError({ code: "BAD_REQUEST", message: "新密码不能和原密码相同" });
    }

    // 加密新密码
    const hashedPassword = await bcrypt.hash(input.newPassword.trim(), 10);
    userToUpdate.password = hashedPassword;
    userToUpdate.updateTime = new Date();

    // 保存更改
    await em.flush();

    return {
      success: true,
      message: `用户 ${userToUpdate.name} 的密码已成功修改`,
    };
  });
