import { TRPCError } from "@trpc/server";
import jwt from "jsonwebtoken";
import { parseCookies } from "nookies"; // 使用 nookies 来解析 cookie
import { Role } from "src/server/db/entities/user";
import { middleware } from "src/server/trpc/def";
import redis from "src/utils/redis/redis"; // 使用你项目中的 redis 客户端

export const JWT_SECRET = process.env.JWT_SECRET || "";
export const EXPIRE_TIME = Number(process.env.EXPIRE_TIME) || 36000; // JWT 密钥
// 定义 Token 验证的中间件
export const authMiddleware = middleware(async ({ ctx, next }) => {
  // 从请求头中获取 cookie
  const cookies = parseCookies({ req: ctx.req });
  const token = cookies.token; // 获取名为 'token' 的 cookie

  console.log("Auth Middleware: Retrieved token from cookies:", token);

  if (!token) {
    throw new TRPCError({
      code: "UNAUTHORIZED",
      message: "Token is missing from cookies",
    });
  }

  try {
    const decoded = jwt.verify(token, JWT_SECRET);

    // 确保 decoded 是 JwtPayload 并且包含 id
    if (typeof decoded === "string" || !("id" in decoded)) {
      throw new TRPCError({ code: "UNAUTHORIZED", message: "无效的 token" });
    }

    const userId = decoded.id as number;

    // 从 Redis 中获取 session 信息
    const session = await redis.get(`session:${userId}`);

    if (!session) {
      throw new TRPCError({ code: "UNAUTHORIZED", message: "Redis 中的 session 不存在或已过期" });
    }

    // 解析 Redis 中的 session 数据
    const sessionData = JSON.parse(session) as { token: string; role: Role };

    // 验证 Redis 中的 token 是否匹配
    if (sessionData.token !== token) {
      throw new TRPCError({ code: "UNAUTHORIZED", message: "Redis 中的 token 不匹配" });
    }

    // 将用户信息存储到 ctx 中，包含 role
    // ctx.user = {
    //   id: userId,
    //   role: sessionData.role, // 确保 role 属性在这里被赋值
    // };

    return next({
      ctx: {
        ...ctx,
        user: {
          id: userId,
          role: sessionData.role, // 确保 role 属性在这里被赋值
        },
      },
    });
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  } catch (error) {
    throw new TRPCError({ code: "UNAUTHORIZED", message: "无效的 token" });
  }
});
