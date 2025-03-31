import { EntityManager } from "@mikro-orm/core";
import { TRPCError } from "@trpc/server";
import { UserConversations } from "src/server/db/entities/userConversations"; // 引入 UserConversations 实体
import { authProcedure } from "src/server/trpc/procedure/base";
import { forkEntityManager } from "src/utils/getOrm";
import { z } from "zod";

// 输入模式：查询开始时间和结束时间
const QueryConversationsInput = z.object({
  startDate: z.string(), // 开始日期
  endDate: z.string(), // 结束日期
});

// 输出模式：返回对话数目和总问答数
const QueryConversationsOutput = z.object({
  conversationCount: z.number(), // 指定时间段内新增的对话数
  totalConversationsCount: z.number(), // 总问答数（不受时间限制）
});

// 创建查询新增对话数目和总问答数的路由器
export const getNewConversationsCount = authProcedure
  .meta({
    openapi: {
      method: "GET",
      path: "/statistics/new-conversations",
      tags: ["statistics"],
      summary: "查询一段时间内新增的对话数目和总问答数",
    },
  })
  .input(QueryConversationsInput)
  .output(QueryConversationsOutput)
  .query(async ({ input, ctx: { user } }) => {
    // 检查用户是否具备管理员权限
    if (user?.role !== "ADMIN") {
      throw new TRPCError({ code: "FORBIDDEN", message: "没有权限访问该资源" });
    }

    // 获取 EntityManager
    const em: EntityManager = await forkEntityManager();

    const { startDate, endDate } = input;

    try {
      // 查询在指定时间段内新增的对话数
      const conversationCount = await em.count(UserConversations, {
        createTime: {
          $gte: new Date(startDate), // 开始时间
          $lte: new Date(endDate), // 结束时间
        },
      });

      // 查询总问答数，不受时间限制
      const totalConversationsCount = await em.count(UserConversations);

      // 返回新增对话数和总问答数
      return {
        conversationCount,
        totalConversationsCount,
      };
    } catch (error) {
      console.error("Error occurred while querying conversations:", error);
      throw new TRPCError({
        code: "INTERNAL_SERVER_ERROR",
        message: "查询新增对话和总问答数时发生错误",
      });
    }
  });
