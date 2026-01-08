import { EntityManager } from "@mikro-orm/core";
import { TRPCError } from "@trpc/server";
import bcrypt from "bcryptjs";
import CryptoJS from "crypto-js";
import { sign } from "jsonwebtoken";
import { OperationLog } from "src/server/db/entities/operationLog";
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

const MAX_FAIL = 5;
const LOCK_TIME_SECONDS = 2 * 60 * 60; // 2小时

// AES密钥，需与前端一致！
const ENCRYPT_KEY = "xiaosuan";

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
        // 检查是否被锁定
        const lockKey = `login:lock:${input.identity}`;
        const failKey = `login:fail:${input.identity}`;
        const isLocked = await redis.get(lockKey);
        if (isLocked) {
          const durationMs = Date.now() - start;
          const operationLog = new OperationLog({
            path: "用户登录",
            type: "mutation",
            input: `尝试登录用户ID: ${input.identity}`,
            output: "账号已锁定",
            durationMs,
            status: "NOT-OK",
            ip: ip ? ip.toString() : "unknown",
            operator: null,
            timestamp: new Date(),
          });
          await em.persistAndFlush(operationLog);

          throw new TRPCError({
            code: "FORBIDDEN",
            message: "该账号因连续输错密码已被锁定，请2小时后再试。",
          });
        }

        // 查找用户
        const user = await em.findOne(User, { identity: input.identity });

        // 用户不存在
        if (!user) {
          const durationMs = Date.now() - start;
          const operationLog = new OperationLog({
            path: "用户登录",
            type: "mutation",
            input: `尝试登录用户ID: ${input.identity}`,
            output: "用户未找到",
            durationMs,
            status: "NOT-OK",
            ip: ip ? ip.toString() : "unknown",
            timestamp: new Date(),
            operator: null,
          });
          await em.persistAndFlush(operationLog);

          throw new TRPCError({ code: "NOT_FOUND", message: "用户未找到" });
        }

        // 用户已被逻辑删除
        if (user.delete) {
          const durationMs = Date.now() - start;
          const operationLog = new OperationLog({
            path: "用户登录",
            type: "mutation",
            input: `尝试登录用户ID: ${input.identity}`,
            output: "用户已被删除",
            durationMs,
            status: "NOT-OK",
            ip: ip ? ip.toString() : "unknown",
            operator: user,
            timestamp: new Date(),
          });
          await em.persistAndFlush(operationLog);

          throw new TRPCError({ code: "FORBIDDEN", message: "该用户已被删除，请咨询系统管理员" });
        }

        // 用户已被停用
        if (user.enabled === false) {
          const durationMs = Date.now() - start;
          const operationLog = new OperationLog({
            path: "用户登录",
            type: "mutation",
            input: `尝试登录用户ID: ${input.identity}`,
            output: "用户已被停用",
            durationMs,
            status: "NOT-OK",
            ip: ip ? ip.toString() : "unknown",
            operator: user,
            timestamp: new Date(),
          });
          await em.persistAndFlush(operationLog);

          throw new TRPCError({ code: "FORBIDDEN", message: "该用户已被停用，请咨询系统管理员" });
        }

        let decryptedPassword: string;
        try {
          decryptedPassword = CryptoJS.AES.decrypt(input.password, ENCRYPT_KEY).toString(CryptoJS.enc.Utf8);
          if (!decryptedPassword) throw new Error("密码解密失败");
        } catch (e) {
          const durationMs = Date.now() - start;
          const operationLog = new OperationLog({
            path: "用户登录",
            type: "mutation",
            input: `尝试登录用户ID: ${input.identity}`,
            output: "密码解密失败",
            durationMs,
            status: "NOT-OK",
            ip: ip ? ip.toString() : "unknown",
            operator: user,
            timestamp: new Date(),
          });
          await em.persistAndFlush(operationLog);

          throw new TRPCError({ code: "UNAUTHORIZED", message: "密码解密失败" });
        }

        // ===== 用bcrypt校验数据库密码 =====
        const isPasswordValid = await bcrypt.compare(decryptedPassword, user.password);
        if (!isPasswordValid) {
          // 增加失败次数
          const failCount = await redis.incr(failKey);
          if (failCount === 1) {
            await redis.expire(failKey, 24 * 60 * 60);
          }
          if (failCount >= MAX_FAIL) {
            await redis.set(lockKey, "1", "EX", LOCK_TIME_SECONDS);
            await redis.del(failKey);

            const durationMs = Date.now() - start;
            const operationLog = new OperationLog({
              path: "用户登录",
              type: "mutation",
              input: `尝试登录用户ID: ${input.identity}`,
              output: "账号已锁定",
              durationMs,
              status: "NOT-OK",
              ip: ip ? ip.toString() : "unknown",
              operator: user,
              timestamp: new Date(),
            });
            await em.persistAndFlush(operationLog);

            throw new TRPCError({
              code: "FORBIDDEN",
              message: "该账号因连续输错密码已被锁定，请2小时后再试。",
            });
          } else {
            const durationMs = Date.now() - start;
            const operationLog = new OperationLog({
              path: "用户登录",
              type: "mutation",
              input: `尝试登录用户ID: ${input.identity}`,
              output: `密码错误，第${failCount}次`,
              durationMs,
              status: "NOT-OK",
              ip: ip ? ip.toString() : "unknown",
              operator: user,
              timestamp: new Date(),
            });
            await em.persistAndFlush(operationLog);

            throw new TRPCError({
              code: "UNAUTHORIZED",
              message: `密码错误，累计${failCount}次，输错${MAX_FAIL}次将锁定账号2小时。`,
            });
          }
        }

        // 登录成功，清除失败计数和锁定状态
        await redis.del(failKey);
        await redis.del(lockKey);

        // 生成JWT令牌
        const token = sign({ id: user.id }, JWT_SECRET, {
          expiresIn: "1d",
        });

        // 将用户信息存储在 Redis 中（支持多端同时登录）
        await redis.set(
          `session:${user.id}:${token}`,
          JSON.stringify({ token, role: user.role }),
          "EX",
          36000,
        );

        // 记录操作日志（登录成功）
        const durationMs = Date.now() - start;
        const operationLog = new OperationLog({
          path: "用户登录",
          type: "mutation",
          input: `用户${user.name}登录`,
          output: `用户${user.name}登录成功`,
          durationMs,
          status: "OK",
          ip: ip ? ip.toString() : "unknown",
          operator: user,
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
        throw error;
      }
    }),
});
