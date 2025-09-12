import { EntityManager } from "@mikro-orm/core";
import { TRPCError } from "@trpc/server";
import bcrypt from "bcryptjs";
import CryptoJS from "crypto-js";
import { KnowledgeBase } from "src/server/db/entities/knowledgeBase";
import { KnowledgeBaseUserRelation } from "src/server/db/entities/knowledgeBaseUserRelation";
import { OperationLog } from "src/server/db/entities/operationLog"; // 引入操作日志相关的实体
import { Role, User } from "src/server/db/entities/user";
import { baseProcedure } from "src/server/trpc/procedure/base";
import { forkEntityManager } from "src/utils/getOrm";
import { z } from "zod";

const ENCRYPT_KEY = "xiaosuan";

// 定义注册输入模式
export const RegisterInput = z.object({
  name: z.string(),
  identity: z.string().min(3, "用户 ID 至少包含 3 个字符"), // identity 字段
  password: z.string().min(6, "密码至少包含 6 个字符"),
  email: z.string().optional(),
  phone: z.string().optional(),
  role: z.string().optional(),
  department: z.string().min(1, "需要填写部门"), // 新增部门字段，改为必填
});

// 定义注册响应模式
export const RegisterResponseSchema = z.object({
  status: z.string(),
  message: z.string(),
  id: z.number(), // 可选的用户 ID
});

// 创建 auth 路由器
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

    const { name, identity, password, email, phone, role, department } = input;
    const em: EntityManager = await forkEntityManager();

    // 检查 identity 是否唯一
    const existingUserByIdentity = await em.findOne(User, { identity });
    if (existingUserByIdentity) {
      throw new TRPCError({ code: "CONFLICT", message: "用户 ID 已存在" });
    }

    const ip = ctx.req.headers["x-forwarded-for"] || ctx.req.connection.remoteAddress;
    let decryptedPassword: string;
    try {
      decryptedPassword = CryptoJS.AES.decrypt(password, ENCRYPT_KEY).toString(CryptoJS.enc.Utf8);
      if (!decryptedPassword) throw new Error("密码解密失败");
    } catch (e) {
      throw new TRPCError({ code: "BAD_REQUEST", message: "密码解密失败" });
    }


    const id = await registerUser(em, identity, name, decryptedPassword, email, phone, role, department, ip);

    return { status: "success", message: "用户注册成功", id };
  });


export async function registerUser(em, identity, name, password, email, phone, role, department, ip) {

  const start = Date.now();
  // 对密码进行哈希处理
  const hashedPassword = await bcrypt.hash(password, 10);

  // 创建新用户并保存到数据库
  const newUser = new User({
    name: name,
    identity: identity, // 使用 identity 字段
    role:
      role == "ADMIN"
        ? Role.ADMIN
        : role == "LIBRARY_ADMIN"
          ? Role.LIBRARY_ADMIN
          : Role.USER,
    email: email || "", // 如果没有提供邮箱，则默认为空字符串
    phone: phone || "",
    department: department || "", // 如果没有提供部门，则默认为空字符串
    password: hashedPassword, // 保存哈希后的密码
    delete: false, // 新用户默认未删除
    createTime: new Date(),
    updateTime: new Date(),
  });

  // 保存用户
  await em.persistAndFlush(newUser);

  // 获取所有公开的智能体（isPrivate 为 false）
  const publicKnowledgeBases = await em.find(KnowledgeBase, {
    permission: "public",
  });

  // 创建用户与公开智能体的关系
  const knowledgeBaseUserRelations = publicKnowledgeBases.map(
    (kb) =>
      new KnowledgeBaseUserRelation({
        knowledgeBase: kb,
        user: newUser,
        isAdmin: false, // 假设新用户默认不是管理员
        createTime: new Date(),
      }),
  );

  // 保存用户和智能体的关系
  await em.persistAndFlush(knowledgeBaseUserRelations);

  const durationMs = Date.now() - start;

  const operationLog = new OperationLog({
    path: "用户注册",
    type: "mutation",
    input: `新用户 ${newUser.name} 注册`, // 序列化输入
    output: `新用户 ${newUser.name} 注册成功`, // 序列化输出
    durationMs,
    status: "OK", // 注册成功，状态为OK
    ip: ip ? ip.toString() : "unknown", // 如果 IP 不存在，记录为 'unknown'
    timestamp: new Date(),
    operator: newUser,
  });

  try {
    // 记录操作日志
    await em.persistAndFlush(operationLog);
  } catch (error) {
    if (error instanceof Error) {
      console.error("Failed to persist operation log:", error.message);
    } else {
      console.error("Failed to persist operation log:", error);
    }
  }
  return newUser.id; // 返回新用户的 ID
}
