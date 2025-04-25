import { EntityManager } from "@mikro-orm/core";
import { TRPCError } from "@trpc/server";
import bcrypt from "bcryptjs";
import { sign } from "jsonwebtoken";
import { OperationLog } from "src/server/db/entities/operationLog"; // 引入操作日志和用户相关的实体
import { User } from "src/server/db/entities/user";
import { procedure, router } from "src/server/trpc/def";
import { JWT_SECRET } from "src/server/trpc/middleware/verifyToken";
import { forkEntityManager } from "src/utils/getOrm";
import redis from "src/utils/redis/redis";
import { z } from "zod";

// 定义登录输入模式
export const LoginInput = z.object({
  identity: z.string(),
  password: z.string(),
});

// 定义登录响应模式
export const LoginResponseSchema = z.object({
  token: z.string(),
  id: z.number(),
  username: z.string(),
  role: z.string(),
});

// 创建 auth 路由器
export const authRouter = router({
  login: procedure
    .meta({
      openapi: {
        method: "POST",
        path: "/auth/login",
        tags: ["auth"],
        summary: "用户登录",
      },
    })
    .input(LoginInput)
    .output(LoginResponseSchema)
    .mutation(async ({ input, ctx }) => {
      const em: EntityManager = await forkEntityManager();
      const start = Date.now();

      const ip = ctx.req.headers["x-forwarded-for"] || ctx.req.connection.remoteAddress;

      try {
        // 根据用户的身份标识（用户名、邮箱或其他身份字段）查找用户
        const user = await em.findOne(User, { identity: input.identity });

        // 如果用户不存在
        if (!user) {
          const durationMs = Date.now() - start;
          const operationLog = new OperationLog({
            path: "用户登录",
            type: "mutation",
            input: `尝试登录用户ID: ${input.identity}`, // 记录尝试的用户ID
            output: "用户未找到", // 输出错误信息
            durationMs,
            status: "NOT-OK", // 状态为失败
            ip: ip ? ip.toString() : "unknown", // 如果 IP 不存在，记录为 'unknown'
            timestamp: new Date(),
            operator: null, // 没有找到用户，操作人设置为 null
          });
          await em.persistAndFlush(operationLog);

          throw new TRPCError({ code: "NOT_FOUND", message: "用户未找到" });
        }

        // 如果用户已被逻辑删除
        if (user.delete) {
          const durationMs = Date.now() - start;
          const operationLog = new OperationLog({
            path: "用户登录",
            type: "mutation",
            input: `尝试登录用户ID: ${input.identity}`, // 记录尝试的用户ID
            output: "用户已被删除", // 输出错误信息
            durationMs,
            status: "NOT-OK", // 状态为失败
            ip: ip ? ip.toString() : "unknown",
            operator: user, // 将尝试登录的用户关联到日志
            timestamp: new Date(),
          });
          await em.persistAndFlush(operationLog);

          throw new TRPCError({ code: "FORBIDDEN", message: "该用户已被删除，请咨询系统管理员" });
        }

        // 验证密码
        const isPasswordValid = await bcrypt.compare(input.password, user.password);
        if (!isPasswordValid) {
          const durationMs = Date.now() - start;
          const operationLog = new OperationLog({
            path: "用户登录",
            type: "mutation",
            input: `尝试登录用户ID: ${input.identity}`, // 记录尝试的用户ID
            output: "密码错误", // 输出错误信息
            durationMs,
            status: "NOT-OK", // 状态为失败
            ip: ip ? ip.toString() : "unknown",
            operator: user, // 将尝试登录的用户关联到日志
            timestamp: new Date(),
          });
          await em.persistAndFlush(operationLog);

          throw new TRPCError({ code: "UNAUTHORIZED", message: "无效的凭据" });
        }

        // 生成JWT令牌，并将用户的 id 字段包含在 payload 中
        const token = sign({ id: user.id }, JWT_SECRET, {
          expiresIn: "1d",
        });

        // 将用户信息存储在 Redis 中，使用用户ID作为键
        await redis.set(
          `session:${user.id}`,
          JSON.stringify({ token, role: user.role }), // 将 role 信息一起存储
          "EX",
          36000, // 设置 10 小时过期时间
        );

        // 记录操作日志（登录成功）
        const durationMs = Date.now() - start;
        const operationLog = new OperationLog({
          path: "用户登录",
          type: "mutation",
          input: `用户${user.name}登录`, // 序列化输入
          output: `用户${user.name}登录成功`, // 序列化输出
          durationMs,
          status: "OK", // 登录成功，状态为OK
          ip: ip ? ip.toString() : "unknown", // 如果 IP 不存在，记录为 'unknown'
          operator: user, // 将当前登录用户关联到操作日志
          timestamp: new Date(),
        });

        try {
          await em.persistAndFlush(operationLog);
        } catch (error) {
          console.error("Failed to persist operation log:", error);
        }

        // 返回 token 和用户信息
        return {
          token,
          id: user.id,
          username: user.identity,
          role: user.role,
        };
      } catch (error) {
        console.error("Login error:", error);
        throw error; // 抛出错误以便前端捕获
      }
    }),
});
