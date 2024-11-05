import { EntityManager } from "@mikro-orm/core";
import { UnansweredQuestion } from "src/server/db/entities/noAnswerQuestion";
import { User } from "src/server/db/entities/user";
import { authProcedure } from "src/server/trpc/procedure/base";
import { forkEntityManager } from "src/utils/get-orm";
import { z } from "zod";

export const createUnansweredQuestion = authProcedure
  .meta({
    openapi: {
      method: "POST",
      path: "/unanswered-question/create",
      tags: ["unanswered-question"],
      summary: "添加未回复问题记录",
    },
  })
  .input(
    z.object({
      question: z.string(), // 问题内容
      knowledgeBaseName: z.string(), // 知识库名称
    }),
  )
  .mutation(async ({ input, ctx }) => {
    const em: EntityManager = await forkEntityManager();

    if (!ctx.user) {
      throw new Error("User not authenticated or not found");
    }

    // 加载完整的用户信息
    const user = await em.findOne(User, { id: ctx.user.id });
    if (!user) {
      throw new Error("User not authenticated or not found");
    }

    // 创建 UnansweredQuestion 实例并将数据存储到数据库
    const unansweredQuestion = new UnansweredQuestion({
      user, // 使用完整的 User 实例
      question: input.question,
      knowledgeBase: input.knowledgeBaseName,
      createdAt:  new Date(),
    });

    await em.persistAndFlush(unansweredQuestion);

    return {
      status: "success",
      message: "未回复问题记录已添加",
      data: unansweredQuestion,
    };
  });
