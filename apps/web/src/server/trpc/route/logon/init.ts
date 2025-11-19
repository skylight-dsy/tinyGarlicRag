import { EntityManager } from "@mikro-orm/core";
import { TRPCError } from "@trpc/server";
import { User } from "src/server/db/entities/user";
import { baseProcedure } from "src/server/trpc/procedure/base";
import { forkEntityManager } from "src/utils/getOrm";

import { register, RegisterInput, RegisterResponseSchema } from "./userLogon";

// 系统初始化，admin账号注册
export const init = baseProcedure
  .meta({
    openapi: {
      method: "POST",
      path: "/init",
      tags: ["auth"],
      summary: "平台初始化，创建admin用户",
    },
  })
  .input(RegisterInput)
  .output(RegisterResponseSchema)
  .mutation(async ({ input, ctx }) => {
    const { name, identity, password, email, phone, role, departmentId, title } = input;

    const em: EntityManager = await forkEntityManager();
    const existUser = await em.count(User);
    if (existUser > 0) {
      throw new TRPCError({ code: "CONFLICT", message: "系统已初始化过，请直接登录" });
    }

    // 直接调用 register 逻辑，传递 departmentId、title
    // 由于 register 需要 ctx，需要模拟一个 ctx 或直接调用注册逻辑代码
    // 这里演示直接“手动”调用注册逻辑（推荐更清晰）

    // 检查 identity 是否唯一
    const existingUser = await em.findOne(User, { identity });
    if (existingUser) {
      throw new TRPCError({ code: "CONFLICT", message: "用户ID已存在" });
    }

    // 查找部门实体
    const { Department } = await import("src/server/db/entities/department");
    const department = await em.findOne(Department, { id: departmentId });
    if (!department) {
      throw new TRPCError({ code: "BAD_REQUEST", message: "部门/团队不存在" });
    }

    const bcrypt = await import("bcryptjs");
    const hashedPassword = await bcrypt.hash(password, 10);

    const { Role } = await import("src/server/db/entities/user");
    const newUser = new User({
      name,
      identity,
      role: role ? Role[role] : Role.ADMIN, // 强制admin
      phone,
      email,
      password: hashedPassword,
      department,
      title,
      delete: false,
      createTime: new Date(),
      updateTime: new Date(),
      enabled: true,
    });

    await em.persistAndFlush(newUser);

    // 公开知识库自动关联
    const { KnowledgeBase } = await import("src/server/db/entities/knowledgeBase");
    const { KnowledgeBaseUserRelation } = await import("src/server/db/entities/knowledgeBaseUserRelation");
    const publicKnowledgeBases = await em.find(KnowledgeBase, {
      permission: "public",
    });

    const knowledgeBaseUserRelations = publicKnowledgeBases.map(
      (kb) =>
        new KnowledgeBaseUserRelation({
          knowledgeBase: kb,
          user: newUser,
          isAdmin: true, // admin初始化为true
          createTime: new Date(),
        }),
    );
    await em.persistAndFlush(knowledgeBaseUserRelations);

    // 操作日志
    const { OperationLog } = await import("src/server/db/entities/operationLog");
    const durationMs = 0;
    const ipHeader = ctx.req?.headers?.["x-forwarded-for"];
    const ip =
      Array.isArray(ipHeader)
        ? ipHeader[0]
        : typeof ipHeader === "string"
          ? ipHeader
          : ctx.req?.connection?.remoteAddress || "unknown";

    const operationLog = new OperationLog({
      path: "系统初始化",
      type: "mutation",
      input: `初始化用户 ${newUser.name} 注册`,
      output: `初始化用户 ${newUser.name} 注册成功`,
      durationMs,
      status: "OK",
      ip,
      timestamp: new Date(),
      operator: newUser,
    });

    try {
      await em.persistAndFlush(operationLog);
    } catch (error) {
      if (error instanceof Error) {
        console.error("Failed to persist operation log:", error.message);
      } else {
        console.error("Failed to persist operation log:", error);
      }
    }

    return { status: "success", message: "系统初始化成功，admin账号已注册", id: newUser.id };
  });
