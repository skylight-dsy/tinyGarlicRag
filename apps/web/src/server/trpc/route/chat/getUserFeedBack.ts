import { EntityManager } from "@mikro-orm/core";
import { UnsatisfactoryAnswer } from "src/server/db/entities/dislikeQuestion";
import { KnowledgeBase } from "src/server/db/entities/knowledgeBase";
import { SatisfactoryQuestion } from "src/server/db/entities/satisfactoryQuestion";
import { authProcedure } from "src/server/trpc/procedure/base";
import { forkEntityManager } from "src/utils/getOrm";
import { z } from "zod";

// Helper 函数：将日期转换为东八区时间
const toEastEight = (date: Date): string => {
  const offset = 8 * 60; // 东八区偏移分钟
  const localTime = new Date(date.getTime() + offset * 60 * 1000);
  return localTime.toISOString().replace("T", " ").substring(0, 19); // 转换为 YYYY-MM-DD HH:mm:ss 格式
};

export const getUserSatisfactionFeedback = authProcedure
  .input(
    z.object({
      knowledgeBase: z.string(), // 智能体名称
      userSearch: z.string().optional(), // 用户ID或用户名模糊匹配（可选）
      questionSearch: z.string().optional(), // 问题模糊匹配（可选）
      isSatisfied: z.boolean().optional(), // 满意或不满意（可选）
      isProcessed: z.boolean().optional(), // 是否已处理（可选）
      startDate: z.date().optional(), // 起始时间（可选）
      endDate: z.date().optional(), // 结束时间（可选）
      page: z.number().min(1).default(1), // 页码
      pageSize: z.number().min(1).max(100).default(10), // 每页条数
    }),
  )
  .query(async ({ input }) => {
    const em: EntityManager = await forkEntityManager();

    // 构造基础查询条件
    const knowledgeBase = await em.findOne(KnowledgeBase, { name: input.knowledgeBase });
    if (!knowledgeBase) {
      throw new Error("KnowledgeBase not found.");
    }

    const filters: any = {
      knowledgeBase: knowledgeBase,
    };

    // 用户模糊搜索
    if (input.userSearch) {
      filters.user = {
        $or: [
          { id: parseInt(input.userSearch, 10) || -1 }, // 尝试匹配用户ID
          { name: { $like: `%${input.userSearch}%` } }, // 模糊匹配用户名
        ],
      };
    }
    if (input.questionSearch) {
      filters.question = { $like: `%${input.questionSearch}%` }; // 模糊匹配问题
    }
    if (input.isProcessed !== undefined) {
      filters.isProcessed = input.isProcessed;
    }
    if (input.startDate || input.endDate) {
      filters.feedbackTime = {};
      if (input.startDate) filters.feedbackTime.$gte = input.startDate;
      if (input.endDate) filters.feedbackTime.$lte = input.endDate;
    }

    // 查询逻辑：根据 isSatisfied 查询单一实体或两个实体的组合
    let results: any[] = [];
    let total = 0;

    const offset = (input.page - 1) * input.pageSize;

    if (input.isSatisfied === undefined) {
      // 查询两个实体的组合（分页）
      const [satisfiedResults, satisfiedTotal] = await em.findAndCount(SatisfactoryQuestion, filters, {
        offset,
        limit: input.pageSize,
        orderBy: { feedbackTime: "DESC" },
        populate: ["user"],
      });

      const [unsatisfiedResults, unsatisfiedTotal] = await em.findAndCount(UnsatisfactoryAnswer, filters, {
        offset: Math.max(0, offset - satisfiedTotal),
        limit: Math.max(0, input.pageSize - satisfiedResults.length),
        orderBy: { feedbackTime: "DESC" },
        populate: ["user"],
      });

      // 合并结果
      results = [...satisfiedResults, ...unsatisfiedResults];
      total = satisfiedTotal + unsatisfiedTotal;
    } else {
      // 查询单一实体（分页）
      const entity = input.isSatisfied ? SatisfactoryQuestion : UnsatisfactoryAnswer;
      const [entityResults, entityTotal] = await em.findAndCount(entity, filters, {
        offset,
        limit: input.pageSize,
        orderBy: { feedbackTime: "DESC" },
        populate: ["user"],
      });

      results = entityResults;
      total = entityTotal;
    }

    // 格式化返回数据
    const data = results.map((item, index) => ({
      question: item.question,
      key: item.id,
      index: index + 1 + offset,
      username: item.user.id,
      asker: item.user.name,
      date: toEastEight(item.feedbackTime), // 调用转换为东八区时间
      feedback: item instanceof SatisfactoryQuestion ? "满意" : "不满意",
      status: item.isProcessed ? "已处理" : "未处理",
      answer: item instanceof SatisfactoryQuestion
        ? item.satisfactoryAnswer // SatisfactoryQuestion 使用 satisfactoryAnswer
        : item.unsatisfactoryAnswer, // UnsatisfactoryAnswer 使用 unsatisfactoryAnswer
    }));

    return {
      data,
      pagination: {
        total,
        page: input.page,
        pageSize: input.pageSize,
      },
    };
  });
