import { EntityManager } from "@mikro-orm/core";
import { TRPCError } from "@trpc/server";
import { eachDayOfInterval, format } from "date-fns";
import { UnsatisfactoryAnswer } from "src/server/db/entities/dislikeQuestion";
import { KnowledgeBase } from "src/server/db/entities/knowledgeBase"; // 引入 KnowledgeBase 实体
import { User } from "src/server/db/entities/user";
import { UserConversation } from "src/server/db/entities/userConversations";
import { authProcedure } from "src/server/trpc/procedure/base";
import { forkEntityManager } from "src/utils/get-orm";
import { z } from "zod";

export const getUserSatisfaction = authProcedure
  .meta({
    openapi: {
      method: "GET",
      path: "/user-satisfaction/get",
      tags: ["user-satisfaction"],
      summary: "获取用户满意度统计",
    },
  })
  .input(
    z.object({
      startDate: z.string().transform((str) => new Date(str)), // 开始日期
      endDate: z.string().transform((str) => new Date(str)), // 结束日期
      knowledgeBaseName: z.string(), // 知识库名称
    }),
  )
  .query(async ({ ctx: { user }, input: { startDate, endDate, knowledgeBaseName } }) => {
    const em: EntityManager = await forkEntityManager();

    // 验证用户是否存在
    const foundUser = await em.findOne(User, { id: user?.id });
    if (!foundUser) {
      throw new TRPCError({ code: "NOT_FOUND", message: "用户未找到" });
    }

    // 根据 knowledgeBaseName 查找对应的 knowledgeBaseID
    const knowledgeBase = await em.findOne(KnowledgeBase, { name: knowledgeBaseName });
    if (!knowledgeBase) {
      throw new TRPCError({ code: "NOT_FOUND", message: "知识库未找到" });
    }

    const knowledgeBaseID = knowledgeBase.id;

    // 获取指定时间范围内的所有提问数
    const conversations = await em.find(UserConversation, {
      knowledgeBaseID: knowledgeBaseID, // 使用 knowledgeBaseID 进行过滤
      createTime: { $gte: startDate, $lte: endDate },
    });

    const totalQuestionsByDate: Record<string, number> = {};
    conversations.forEach((conv) => {
      const date = conv.createTime ? format(conv.createTime, "yyyy-MM-dd") : format(new Date(), "yyyy-MM-dd");
      totalQuestionsByDate[date] = (totalQuestionsByDate[date] || 0) + 1;
    });

    // 获取指定时间范围内的所有不满意反馈
    const unsatisfactoryAnswers = await em.find(UnsatisfactoryAnswer, {
      knowledgeBase: knowledgeBaseName, // 使用 knowledgeBaseName 进行过滤
      feedbackTime: { $gte: startDate, $lte: endDate },
    });

    const unsatisfactoryByDate: Record<string, number> = {};
    unsatisfactoryAnswers.forEach((feedback) => {
      const date = feedback.feedbackTime ? format(feedback.feedbackTime, "yyyy-MM-dd")
        : format(new Date(), "yyyy-MM-dd");
      unsatisfactoryByDate[date] = (unsatisfactoryByDate[date] || 0) + 1;
    });

    // 按日期计算用户满意度
    const dateRange = eachDayOfInterval({ start: startDate, end: endDate });
    const satisfactionData = dateRange.map((date) => {
      const dateString = format(date, "yyyy-MM-dd");
      const totalQuestions = totalQuestionsByDate[dateString] || 0;
      const unsatisfactoryCount = unsatisfactoryByDate[dateString] || 0;
      const satisfaction = totalQuestions > 0
        ? 1 - unsatisfactoryCount / totalQuestions
        : 0;

      return { date: dateString, value: satisfaction };
    });

    return {
      status: "success",
      data: satisfactionData,
    };
  });
