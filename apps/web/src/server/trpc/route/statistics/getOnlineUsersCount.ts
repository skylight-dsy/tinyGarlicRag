import { TRPCError } from "@trpc/server";
import { authProcedure } from "src/server/trpc/procedure/base";
import redis from "src/utils/redis/redis";
import { z } from "zod";

// 创建获取当前在线用户数的路由器
export const getOnlineUsersCount = authProcedure
  .meta({
    openapi: {
      method: "GET",
      path: "/statistics/online-count",
      tags: ["statistics"],
      summary: "获取当前在线用户数",
    },
  })
  .output(
    z.object({
      onlineCount: z.number(),
    }),
  )
  .query(async ({ ctx: { user } }) => {
    // 检查用户权限，假设只有管理员可以查询在线人数
    if (user?.role !== "ADMIN") {
      throw new TRPCError({ code: "FORBIDDEN", message: "没有权限访问该资源" });
    }

    try {
      // 获取所有以 `session:` 开头的键，表示用户的会话
      const keys = await redis.keys("session:*");

      let onlineCount = 0;

      // 检查每个 session key 的 TTL
      for (const key of keys) {
        const ttl = await redis.ttl(key);
        if (ttl > 0) {
          onlineCount += 1; // 只统计未过期的 token
        }
      }

      // 返回在线用户数
      return {
        onlineCount,
      };
    } catch (error) {
      console.error("Error occurred:", error);
      throw new TRPCError({
        code: "INTERNAL_SERVER_ERROR",
        message: "An error occurred while fetching the online user count",
      });
    }
  });
