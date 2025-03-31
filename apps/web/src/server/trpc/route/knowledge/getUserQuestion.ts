import { EntityManager } from "@mikro-orm/core";
import { TRPCError } from "@trpc/server";
import { KnowledgeBase } from "src/server/db/entities/knowledgeBase"; // 引入 KnowledgeBase 实体
import { User } from "src/server/db/entities/user";
import { UserConversations } from "src/server/db/entities/userConversations";
import { authProcedure } from "src/server/trpc/procedure/base";
import { forkEntityManager } from "src/utils/getOrm";
import { z } from "zod";

// 创建获取智能体内问题的路由器
export const getKnowledgeBaseQuestions = authProcedure
  .meta({
    openapi: {
      method: "GET",
      path: "/knowledge-base/questions",
      tags: ["knowledge-base"],
      summary: "获取一定时间范围内的智能体问题列表",
    },
  })
  .input(
    z.object({
      knowledgeBaseName: z.string().optional(), // 添加knowledgeBaseName参数
      startTime: z.string().optional(),
      endTime: z.string().optional(),
      page: z.number().min(1).default(1),
      limit: z.number().min(1).max(100).default(10),
    }),
  )
  .output(
    z.object({
      data: z.array(
        z.object({
          question: z.string(),
          answer: z.string(),
          createTime: z.string().nullable(),
        }),
      ),
      total: z.number(),
      totalPages: z.number(),
      page: z.number(),
      limit: z.number(),
    }),
  )
  .query(async ({ input, ctx: { user } }) => {
    const em: EntityManager = await forkEntityManager();

    // 验证用户是否存在
    const foundUser = await em.findOne(User, { id: user?.id });
    if (!foundUser) {
      throw new TRPCError({ code: "NOT_FOUND", message: "用户未找到" });
    }

    // 检查用户权限
    if (foundUser.role !== "ADMIN") {
      throw new TRPCError({ code: "FORBIDDEN", message: "没有权限访问该资源" });
    }

    const { knowledgeBaseName, startTime, endTime, page, limit } = input;

    // 根据 knowledgeBaseName 查找对应的 knowledgeBaseID
    if (knowledgeBaseName) {
      const knowledgeBase = await em.findOne(KnowledgeBase, { name: knowledgeBaseName });
      if (!knowledgeBase) {
        throw new TRPCError({ code: "NOT_FOUND", message: "智能体未找到" });
      }
    }

    // 构建查询条件
    const where: any = {};

    // 根据时间范围过滤
    if (startTime) {
      where.createTime = { $gte: new Date(startTime) };
    }
    if (endTime) {
      where.createTime = { ...(where.createTime || {}), $lte: new Date(endTime) };
    }

    try {
      // 获取总数
      const total = await em.count(UserConversations, where);

      // 计算总页数
      const totalPages = Math.ceil(total / limit);

      // 分页查询智能体问题
      const userConversations = await em.find(UserConversations, where, {
        populate: ["user"],
        orderBy: { createTime: "DESC" },
        offset: (page - 1) * limit,
        limit,
      });

      // 格式化数据
      const formattedData = userConversations.map((conversation) => ({
        question: conversation.question,
        answer: conversation.answer,
        createTime: conversation.createTime ? conversation.createTime.toISOString() : null,
      }));

      // 返回分页结果
      return {
        data: formattedData,
        total,
        totalPages,
        page,
        limit,
      };
    } catch (error) {
      throw new TRPCError({
        code: "INTERNAL_SERVER_ERROR",
        message: "An error occurred while fetching knowledge base questions",
      });
    } finally {
      em.clear();
    }
  });
