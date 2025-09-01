import { EntityManager } from "@mikro-orm/core";
import { KnowledgeBase } from "src/server/db/entities/knowledgeBase"; // 引入 KnowledgeBase 实体
import { UnansweredQuestion } from "src/server/db/entities/noAnswerQuestion";
import { forkEntityManager } from "src/utils/getOrm";
import { z } from "zod";

import { libraryAdminAuthProcedure } from "../../procedure/base";

export const getUnansweredQuestions = libraryAdminAuthProcedure
  .meta({
    openapi: {
      method: "GET",
      path: "/unanswered-questions",
      tags: ["unanswered-question"],
      summary: "获取指定智能体的未回答问题，按处理状态排序",
    },
  })
  .input(
    z.object({
      knowledgeBase: z.string(), // 智能体名称
      page: z.number().min(1).default(1), // 页码，默认为1
      pageSize: z.number().min(1).max(100).default(10), // 每页数量，默认为10
      question: z.string().optional(), // 可选的查询问题内容
      startDate: z.string().optional(), // 可选的开始日期
      endDate: z.string().optional(), // 可选的结束日期
      isProcessed: z.boolean().optional().nullable(), // 是否已处理
    }),
  )
  .query(async ({ input }) => {
    const em: EntityManager = await forkEntityManager();

    // 根据智能体名称查找对应的 KnowledgeBase 实体
    const knowledgeBase = await em.findOne(KnowledgeBase, { name: input.knowledgeBase });
    if (!knowledgeBase) {
      throw new Error("KnowledgeBase not found");
    }

    // 计算分页偏移量
    const offset = (input.page - 1) * input.pageSize;


    // 创建查询条件
    const where: Record<string, any> = {};

    // 模糊匹配 question 字段
    if (input.question) {
      where.question = { $like: `%${input.question}%` };
    }

    // 时间范围
    where.createdAt = {};
    if (input.startDate) {
      where.createdAt.$gte = new Date(input.startDate);
    }
    if (input.endDate) {
      where.createdAt.$lte = new Date(input.endDate);
    }

    // 是否处理
    if (input.isProcessed !== undefined && input.isProcessed !== null) {
      where.isProcessed = input.isProcessed;
    }

    // 查询指定智能体的未回答问题，按 isProcessed 排序
    const [unansweredQuestions, totalCount] = await em.findAndCount(
      UnansweredQuestion,
      { knowledgeBase: knowledgeBase.id, ...where }, // 使用 KnowledgeBase 的 id 进行查询
      {
        orderBy: { isProcessed: "ASC", createdAt: "DESC" }, // 未处理的排前面，按创建时间降序排列
        offset,
        limit: input.pageSize,
        populate: ["user"], // 确保关联的 user 字段被加载
      },
    );

    // 格式化结果，返回 user.name 而非 user.id
    const data = unansweredQuestions.map((question, idx) => ({
      key: offset + idx + 1, // 跨页唯一递增
      id: question.id,
      question: question.question, // 具体问题内容
      isProcessed: question.isProcessed,
      createTime: question.createdAt,
      userName: question.user?.name || "Unknown User", // 返回 user.name
      identity: question.user?.identity || "Unknown User", // 返回 user.name
      status: question.isProcessed ? "已处理" : "未处理",
      expertAnswer: question.expertAnswer,
    }));

    return {
      status: "success",
      data,
      pagination: {
        total: totalCount,
        page: input.page,
        pageSize: input.pageSize,
      },
    };
  });
