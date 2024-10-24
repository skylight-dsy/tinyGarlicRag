import { EntityManager } from "@mikro-orm/core";
import { TRPCError } from "@trpc/server";
import { UnsatisfactoryAnswer } from "src/server/db/entities/dislikeQuestion";
import { User } from "src/server/db/entities/user";
import { authProcedure } from "src/server/trpc/procedure/base";
import { forkEntityManager } from "src/utils/get-orm";
import { z } from "zod";

// 定义输入模式
export const PutDislikeQuestionSchema = z.object({
  question: z.string(), // 用户对问题的反馈
  unsatisfactoryAnswer: z.string(), // 用户不满意的回答
  knowledgeBase: z.string(), // 知识库名称
});

// 定义响应模式
export const PutDislikeQuestionResponseSchema = z.object({
  status: z.string(),
  message: z.string(),
});

// 使用 authProcedure 创建路由
export const putDislikeQuestion = authProcedure
  .meta({
    openapi: {
      method: "POST",
      path: "/questions/dislike",
      tags: ["feedback"],
      summary: "提交不满意的回答反馈",
    },
  })
  .input(PutDislikeQuestionSchema)
  .output(PutDislikeQuestionResponseSchema)
  .mutation(async ({ input, ctx: { user } }) => {
    const em: EntityManager = await forkEntityManager();

    // 验证用户是否存在
    const foundUser = await em.findOne(User, { id: user?.id });
    if (!foundUser) {
      throw new TRPCError({ code: "NOT_FOUND", message: "用户未找到" });
    }

    // 创建 UnsatisfactoryAnswer 实例
    const newFeedback = new UnsatisfactoryAnswer({
      user: foundUser,
      question: input.question,
      unsatisfactoryAnswer: input.unsatisfactoryAnswer,
      knowledgeBase: input.knowledgeBase,
    });

    // 将反馈保存到数据库
    await em.persistAndFlush(newFeedback);

    return {
      status: "success",
      message: "反馈已成功提交",
    };
  });
