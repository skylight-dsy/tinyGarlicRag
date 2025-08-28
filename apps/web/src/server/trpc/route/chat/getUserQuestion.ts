import { EntityManager } from "@mikro-orm/core";
import { KnowledgeBase } from "src/server/db/entities/knowledgeBase";
import { UserConversations } from "src/server/db/entities/userConversations";
import { libraryAdminAuthProcedure } from "src/server/trpc/procedure/base";
import { forkEntityManager } from "src/utils/getOrm";
import { z } from "zod";

export const getMentionedQuestionsStatistics = libraryAdminAuthProcedure
  .input(
    z.object({
      knowledgeBaseName: z.string(), // 智能体名称
      page: z.number().default(1), // 当前页码
      pageSize: z.number().default(10), // 每页数量
      question: z.string().optional(), // 可选的查询问题内容
      startDate: z.string().optional(), // 可选的开始日期
      endDate: z.string().optional(), // 可选的结束日期
      isProcessed: z.boolean().optional().nullable(), // 是否已处理
    }),
  )
  .query(async ({ input }) => {
    const em: EntityManager = await forkEntityManager();
    const { knowledgeBaseName, page, pageSize } = input;

    // 查找 KnowledgeBase 实体
    const knowledgeBase = await em.findOne(KnowledgeBase, { name: knowledgeBaseName });

    if (!knowledgeBase) {
      throw new Error("智能体未找到");
    }

    // 创建查询条件
    const where: Record<string, any> = {};

    // 模糊匹配 question 字段
    if (input.question) {
      where.question = { $like: `%${input.question}%` };
    }

    // 时间范围
    where.createTime = {};
    if (input.startDate) {
      where.createTime.$gte = new Date(input.startDate);
    }
    if (input.endDate) {
      where.createTime.$lte = new Date(input.endDate);
    }

    // 是否处理，仅当 isProcessed 为 true/false 时加筛选条件
    if (input.isProcessed !== undefined && input.isProcessed !== null) {
      where.isProcessed = input.isProcessed;
    }

    // 查询
    const [questions, total] = await em.findAndCount(
      UserConversations,
      { knowledgeBase, ...where },
      {
        limit: pageSize,
        offset: (page - 1) * pageSize,
        orderBy: { createTime: "DESC" },
        populate: ["user"],
      },
    );

    // 格式化结果
    const data = questions.map((question, index) => ({
      key: question.id,
      index: index + 1 + (page - 1) * pageSize,
      question: question.question,
      count: 1,
      status: question.isProcessed ? "已处理" : "未处理",
      answer: question.answer,
      userName: question.user?.name || "未知用户",
      identity: question.user?.identity || "未知用户",
      createTime: question.createTime,
      expertAnswer: question.expertAnswer || "",
    }));

    // 统计已处理的问题数量
    const processedCount = questions.filter((q) => q.isProcessed).length;

    return {
      data,
      pagination: {
        total,
        page,
        pageSize,
      },
      processedCount,
    };
  });
