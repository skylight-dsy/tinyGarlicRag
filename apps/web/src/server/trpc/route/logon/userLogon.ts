import { EntityManager } from "@mikro-orm/core";
import { TRPCError } from "@trpc/server";
import bcrypt from "bcryptjs";
import CryptoJS from "crypto-js";
import { Department } from "src/server/db/entities/department";
import { DepartmentUserRelation } from "src/server/db/entities/departmentUserRelation";
import { KnowledgeBase } from "src/server/db/entities/knowledgeBase";
import { KnowledgeBaseUserRelation } from "src/server/db/entities/knowledgeBaseUserRelation";
import { OperationLog } from "src/server/db/entities/operationLog";
import { Role, User } from "src/server/db/entities/user";
import { baseProcedure } from "src/server/trpc/procedure/base";
import { forkEntityManager } from "src/utils/getOrm";
import { z } from "zod";

const ENCRYPT_KEY = "xiaosuan";


// 注册接口输入
export const RegisterInput = z.object({
  identity: z.string().min(3, "用户ID至少3位"),
  name: z.string().min(1, "姓名必填"),
  password: z.string().min(6, "密码至少6位"),
  departmentId: z.preprocess(
    (val) => {
      // 处理 NaN、null、undefined、空字符串等情况
      if (val === null || val === undefined || val === "") {
        return undefined;
      }
      // 如果是 NaN
      if (typeof val === "number" && isNaN(val)) {
        return undefined;
      }
      // 如果是字符串，尝试转换为数字
      if (typeof val === "string") {
        const num = parseInt(val, 10);
        return isNaN(num) ? undefined : num;
      }
      // 如果已经是有效数字，直接返回
      if (typeof val === "number") {
        return val;
      }
      return undefined;
    },
    z.number().optional(),
  ),
  phone: z.string().optional(),
  email: z.string().optional(),
  title: z.string().optional(),
  remark: z.string().optional(),
  role: z.enum(["USER", "ADMIN", "LIBRARY_ADMIN"]).optional(),
});

function getIp(ctx: any): string {
  const ipHeader = ctx.req?.headers?.["x-forwarded-for"];
  if (Array.isArray(ipHeader)) {
    return ipHeader[0] || "unknown";
  }
  if (typeof ipHeader === "string") {
    return ipHeader;
  }
  const connIp = ctx.req?.connection?.remoteAddress;
  if (typeof connIp === "string") {
    return connIp;
  }
  return "unknown";
}

// 注册接口输出
export const RegisterResponseSchema = z.object({
  status: z.string(),
  message: z.string(),
  id: z.number(),
});

// 注册接口
export const register = baseProcedure
  .meta({
    openapi: {
      method: "POST",
      path: "/auth/register",
      tags: ["auth"],
      summary: "用户注册",
    },
  })
  .input(RegisterInput)
  .output(RegisterResponseSchema)
  .mutation(async ({ input, ctx }) => {
    if (process.env.NEXT_PUBLIC_ALLOW_LOGON !== "1") {
      throw new TRPCError({
        code: "FORBIDDEN",
        message: "注册功能已关闭",
      });
    }

    const { identity, name, password, departmentId, phone, email, title, remark, role } = input;
    const em: EntityManager = await forkEntityManager();

    // 检查 identity 是否唯一
    const existingUser = await em.findOne(User, { identity });
    if (existingUser) {
      throw new TRPCError({ code: "CONFLICT", message: "用户ID已存在" });
    }

    // 查找部门实体（如果提供了 departmentId）
    let department: Department | null = null;
    if (departmentId !== undefined && departmentId !== null) {
      department = await em.findOne(Department, { id: departmentId });
      if (!department) {
        throw new TRPCError({ code: "BAD_REQUEST", message: "部门/团队不存在" });
      }
    }

    let decryptedPassword: string;
    try {
      decryptedPassword = CryptoJS.AES.decrypt(password, ENCRYPT_KEY).toString(CryptoJS.enc.Utf8);
      if (!decryptedPassword) throw new Error("密码解密失败");
    } catch (e) {
      throw new TRPCError({ code: "BAD_REQUEST", message: "密码解密失败" });
    }

    const hashedPassword = await bcrypt.hash(decryptedPassword, 10);

    const newUser = new User({
      name,
      identity,
      role: role ? Role[role] : Role.USER,
      phone,
      email,
      password: hashedPassword,
      department: department || undefined,
      title,
      remark,
      delete: false,
      createTime: new Date(),
      updateTime: new Date(),
      enabled: true,
    });

    await em.persistAndFlush(newUser);

    // 只有在有部门的情况下才创建关联关系
    if (department) {
      const newRel = new DepartmentUserRelation({
        department,
        user: newUser,
        createTime: new Date(),
      });
      await em.persistAndFlush(newRel);
    }

    // 公开知识库自动关联
    const publicKnowledgeBases = await em.find(KnowledgeBase, {
      permission: "public",
    });

    const knowledgeBaseUserRelations = publicKnowledgeBases.map(
      (kb) =>
        new KnowledgeBaseUserRelation({
          knowledgeBase: kb,
          user: newUser,
          isAdmin: false,
          createTime: new Date(),
        }),
    );
    await em.persistAndFlush(knowledgeBaseUserRelations);

    // 操作日志
    const durationMs = 0;
    const operationLog = new OperationLog({
      path: "用户注册",
      type: "mutation",
      input: `新用户 ${newUser.name} 注册`,
      output: `新用户 ${newUser.name} 注册成功`,
      durationMs,
      status: "OK",
      ip: getIp(ctx),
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
    return { status: "success", message: "用户注册成功", id: newUser.id };
  });
