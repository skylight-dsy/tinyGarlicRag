import { EntityManager } from "@mikro-orm/core";
import { TRPCError } from "@trpc/server";
import { UnsatisfactoryAnswer } from "src/server/db/entities/dislikeQuestion"; // 引用 UnsatisfactoryAnswer 实体
import { User } from "src/server/db/entities/user"; // 引用 User 实体
import { authProcedure } from "src/server/trpc/procedure/base";
import { forkEntityManager } from "src/utils/getOrm";
import { z } from "zod";

// 定义输入模式
export const DeleteDislikeQuestionSchema = z.object({
  dislikeId: z.number(),
});

// 定义响应模式
export const DeleteDislikeQuestionResponseSchema = z.object({
  status: z.string(),
  message: z.string(),
});

export const deleteDislikeQuestion = authProcedure
  .meta({
    openapi: {
      method: "POST",
      path: "/questions/deleteDislike",
      tags: ["feedback"],
      summary: "取消对某条回答不满意",
    },
  })
  .input(DeleteDislikeQuestionSchema)
  .output(DeleteDislikeQuestionResponseSchema)
  .mutation(async ({ input, ctx: { user } }) => {
    const em: EntityManager = await forkEntityManager();

    const foundUser = await em.findOne(User, { id: user?.id });
    if (!foundUser) {
      throw new TRPCError({ code: "NOT_FOUND", message: "用户未找到" });
    }

    const unsatisfiedAnswer = await em.findOne(UnsatisfactoryAnswer, { id: input.dislikeId });

    if (unsatisfiedAnswer && unsatisfiedAnswer.user.id !== user?.id) {
      throw new TRPCError({ code: "UNAUTHORIZED", message: "不是用户本人的行为" });
    }

    if (unsatisfiedAnswer?.id) {
      await em.nativeDelete(UnsatisfactoryAnswer, { id: unsatisfiedAnswer.id });
    }

    return {
      status: "success",
      message: "dislike信息删除成功",
    };

  });
