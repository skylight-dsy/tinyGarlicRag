import { EntityManager } from "@mikro-orm/core";
import { TRPCError } from "@trpc/server";
import { KnowledgeBase } from "src/server/db/entities/knowledgeBase"; // 引入 KnowledgeBase 实体
import { authProcedure } from "src/server/trpc/procedure/base";
import { forkEntityManager } from "src/utils/get-orm";
import { z } from "zod";

// 输入模式：查询开始时间和结束时间
const QueryKnowledgeBaseInput = z.object({
  startDate: z.string(), // 开始日期
  endDate: z.string(), // 结束日期
});

// 输出模式：返回知识库数量
const QueryKnowledgeBaseOutput = z.object({
  newKnowledgeBaseCount: z.number(), // 在时间范围内新增的知识库数量
  totalKnowledgeBaseCount: z.number(), // 总知识库数量
});

// 创建查询新增知识库数目的路由器
export const getNewKnowledgeBaseCount = authProcedure
  .meta({
    openapi: {
      method: "GET",
      path: "/statistics/new-knowledge-bases",
      tags: ["statistics"],
      summary: "查询一段时间内新增的知识库数量和总知识库数量",
    },
  })
  .input(QueryKnowledgeBaseInput)
  .output(QueryKnowledgeBaseOutput)
  .query(async ({ input, ctx: { user } }) => {
    // 检查用户是否具备管理员权限
    if (user?.role !== "ADMIN") {
      throw new TRPCError({ code: "FORBIDDEN", message: "没有权限访问该资源" });
    }

    // 获取 EntityManager
    const em: EntityManager = await forkEntityManager();

    const { startDate, endDate } = input;

    try {
      // 查询在指定时间段内新增的知识库数量
      const newKnowledgeBaseCount = await em.count(KnowledgeBase, {
        createTime: {
          $gte: new Date(startDate), // 开始时间
          $lte: new Date(endDate), // 结束时间
        },
      });

      // 查询总知识库数量
      const totalKnowledgeBaseCount = await em.count(KnowledgeBase);

      // 返回新增知识库数量和总知识库数量
      return {
        newKnowledgeBaseCount,
        totalKnowledgeBaseCount,
      };
    } catch (error) {
      console.error("Error occurred while querying knowledge bases:", error);
      throw new TRPCError({
        code: "INTERNAL_SERVER_ERROR",
        message: "查询新增知识库和总知识库时发生错误",
      });
    }
  });
