import { EntityManager } from "@mikro-orm/core";
import { TRPCError } from "@trpc/server";
import { UnsatisfactoryAnswer } from "src/server/db/entities/dislikeQuestion"; // 引用 UnsatisfactoryAnswer 实体
import { KnowledgeBase } from "src/server/db/entities/knowledgeBase"; // 引用 KnowledgeBase 实体
import { User } from "src/server/db/entities/user"; // 引用 User 实体
import { authProcedure } from "src/server/trpc/procedure/base";
import { forkEntityManager } from "src/utils/getOrm";
import { z } from "zod";

// 定义输入模式
export const PutDislikeQuestionSchema = z.object({
  question: z.string(),
  unsatisfactoryAnswer: z.string(),
  knowledgeBaseID: z.number(),
});

// 定义响应模式
export const PutDislikeQuestionResponseSchema = z.object({
  status: z.string(),
  message: z.string(),
  dislikeId: z.number(),
});

// 创建路由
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

    // 验证用户
    const foundUser = await em.findOne(User, { id: user?.id });
    if (!foundUser) {
      throw new TRPCError({ code: "NOT_FOUND", message: "用户未找到" });
    }

    // 验证 KnowledgeBase
    const foundKnowledgeBase = await em.findOne(KnowledgeBase, {
      id: input.knowledgeBaseID,
    });
    if (!foundKnowledgeBase) {
      throw new TRPCError({ code: "NOT_FOUND", message: "智能体未找到" });
    }

    // 创建新的反馈
    const newFeedback = new UnsatisfactoryAnswer({
      user: foundUser,
      question: input.question,
      unsatisfactoryAnswer: input.unsatisfactoryAnswer,
      knowledgeBase: foundKnowledgeBase, // 关联 KnowledgeBase 实体
    });

    // 保存反馈
    await em.persistAndFlush(newFeedback);

    return {
      status: "success",
      message: "反馈已成功提交",
      dislikeId: newFeedback.id,
    };
  });
