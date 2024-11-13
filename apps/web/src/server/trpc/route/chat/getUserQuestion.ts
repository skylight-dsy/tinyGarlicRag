import { EntityManager } from "@mikro-orm/core";
import { UserConversation } from "src/server/db/entities/userConversations";
import { authProcedure } from "src/server/trpc/procedure/base";
import { forkEntityManager } from "src/utils/get-orm";
import { z } from "zod";

export const getMentionedQuestionsStatistics = authProcedure
  .input(
    z.object({
      knowledgeBaseName: z.string(), // 知识库名称
      page: z.number().default(1), // 当前页码
      pageSize: z.number().default(10), // 每页数量
    }),
  )
  .query(async ({ input }) => {
    const em: EntityManager = await forkEntityManager();
    const { knowledgeBaseName, page, pageSize } = input;

    // 获取指定知识库中的问题数据，按问题分组计数
    const [questions, total] = await em.findAndCount(
      UserConversation,
      { knowledgeBaseName },
      {
        limit: pageSize,
        offset: (page - 1) * pageSize,
        orderBy: { createTime: "DESC" },
      },
    );

    // 格式化结果数据
    const data = questions.map((question, index) => ({
      key: question.id,
      index: index + 1 + (page - 1) * pageSize, // 动态序号
      question: question.question,
      count: 1, // 默认次数为1，可以根据具体逻辑调整
      status: question.answer ? "已处理" : "未处理",
      answer:question.answer,
    }));

    // 统计已处理的问题数量
    const processedCount = questions.filter((q) => q.answer).length;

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
