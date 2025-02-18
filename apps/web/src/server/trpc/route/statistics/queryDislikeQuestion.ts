import { EntityManager } from "@mikro-orm/core";
import { TRPCError } from "@trpc/server";
import { UnsatisfactoryAnswer } from "src/server/db/entities/dislikeQuestion";
import { User } from "src/server/db/entities/user";
import { authProcedure } from "src/server/trpc/procedure/base";
import { forkEntityManager } from "src/utils/get-orm";
import { z } from "zod";

// 创建获取用户不满意回答的查询路由
export const getDislikeAnswers = authProcedure
  .meta({
    openapi: {
      method: "GET",
      path: "/answers/dislike",
      tags: ["answers"],
      summary: "查询用户不满意的回答记录",
    },
  })
  .input(
    z.object({
      knowledgeBase: z.string().nullable(), // 智能体名称
      startTime: z.string().optional(), // 开始时间
      endTime: z.string().optional(), // 结束时间
      page: z.number().min(1).default(1), // 页码，默认第一页
      limit: z.number().min(1).max(100).default(10), // 每页数量，默认10，最多100
    }),
  )
  .output(
    z.object({
      data: z.array(
        z.object({
          question: z.string(), // 返回问题
          unsatisfactoryAnswer: z.string(), // 返回不满意的回答
          feedbackTime: z.string(), // 返回反馈时间
        }),
      ),
      total: z.number(), // 总数
      page: z.number(), // 当前页
      totalPages: z.number(), // 总页数
    }),
  )
  .query(async ({ input, ctx: { user } }) => {
    const em: EntityManager = await forkEntityManager();

    // 验证用户是否存在
    const foundUser = await em.findOne(User, { id: user?.id });
    if (!foundUser) {
      throw new TRPCError({ code: "NOT_FOUND", message: "用户未找到" });
    }

    // 检查用户权限（如果需要）
    if (foundUser.role !== "ADMIN") {
      throw new TRPCError({ code: "FORBIDDEN", message: "没有权限访问该资源" });
    }

    const { knowledgeBase, startTime, endTime, page, limit } = input;

    // 构建查询条件
    const where: any = {
      knowledgeBase, // 仅查询指定智能体的记录
    };
    if (startTime) {
      where.feedbackTime = { $gte: new Date(startTime) };
    }
    if (endTime) {
      where.feedbackTime = { ...(where.feedbackTime || {}), $lte: new Date(endTime) };
    }

    try {
      // 查询记录的总数
      const total = await em.count(UnsatisfactoryAnswer, where);

      // 计算分页偏移量
      const offset = (page - 1) * limit;

      // 查询分页数据
      const unsatisfactoryAnswers = await em.find(UnsatisfactoryAnswer, where, {
        orderBy: { feedbackTime: "DESC" },
        limit,
        offset,
      });

      // 格式化查询结果
      const data = unsatisfactoryAnswers.map((answer) => ({
        question: answer.question,
        unsatisfactoryAnswer: answer.unsatisfactoryAnswer,
        feedbackTime: answer.feedbackTime.toISOString(), // 转换为ISO格式
      }));

      // 计算总页数
      const totalPages = Math.ceil(total / limit);

      // 返回分页结果
      return {
        data,
        total,
        page,
        totalPages,
      };
    } catch (error) {
      throw new TRPCError({
        code: "INTERNAL_SERVER_ERROR",
        message: "An error occurred while fetching unsatisfactory answers",
      });
    }
  });
