import { EntityManager } from "@mikro-orm/core";
import { TRPCError } from "@trpc/server";
import { UnsatisfactoryAnswer } from "src/server/db/entities/dislikeQuestion";
import { KnowledgeBase } from "src/server/db/entities/knowledgeBase";
import { UnansweredQuestion } from "src/server/db/entities/noAnswerQuestion";
import { SatisfactoryQuestion } from "src/server/db/entities/satisfactoryQuestion";
import { UserConversations } from "src/server/db/entities/userConversations";
import { libraryAdminAuthProcedure } from "src/server/trpc/procedure/base";
import { forkEntityManager } from "src/utils/getOrm";
import { z } from "zod";

// 定义输入模式
export const ChangeStatusSchema = z.object({
  questionId: z.union([z.number().min(1, "问题id不能为空"), z.array(z.number().min(1))]),
  kbName: z.string().min(1, "智能体名称不能为空"),
  source: z.string(),
  isProcessed: z.boolean(),
});

// 定义响应模式
export const ChangeStatusResponseSchema = z.object({
  status: z.string(),
  message: z.string(),
  success: z.boolean(),
});

const sourceMap = {
  noAnswer: UnansweredQuestion,
  mentionedQuestion: UserConversations,
  userSatisfaction: SatisfactoryQuestion,
  userDissatisfaction: UnsatisfactoryAnswer,
};

// 创建提交答案并上传文件的路由
export const changeStatus = libraryAdminAuthProcedure
  .meta({
    openapi: {
      method: "POST",
      path: "/answer/update-process",
      tags: ["answer"],
      summary: "更新问题处理状态",
    },
  })
  .input(ChangeStatusSchema)
  .output(ChangeStatusResponseSchema)
  .mutation(async ({ input }) => {
    const em: EntityManager = await forkEntityManager();

    // 查找智能体实体
    const knowledgeBase = await em.findOne(KnowledgeBase, { name: input.kbName });
    if (!knowledgeBase) {
      throw new TRPCError({
        code: "INTERNAL_SERVER_ERROR",
        message: "未找到对应的智能体",
      });
    }

    // 统一处理为数组
    const questionIds = Array.isArray(input.questionId) ? input.questionId : [input.questionId];

    const Entity = sourceMap[input.source];
    if (!Entity) {
      throw new TRPCError({
        code: "BAD_REQUEST",
        message: `未知的来源类型：${input.source}`,
      });
    }

    // 查询所有目标记录
    const records = await em.find(Entity, {
      id: { $in: questionIds },
      knowledgeBase: knowledgeBase,
    });

    if (records.length !== questionIds.length) {
      const message = questionIds.length > 1 ? "部分问题未找到对应记录" : "未找到匹配的未处理问题记录";
      throw new TRPCError({
        code: "INTERNAL_SERVER_ERROR",
        message,
      });
    }

    // 更新字段
    for (const record of records) {
      if ("isProcessed" in record) {
        record.isProcessed = !input.isProcessed;
      }
      if ("createdAt" in record) {
        record.createdAt = new Date();
      }
      if ("createTime" in record) {
        record.createTime = new Date();
      }
    }

    await em.persistAndFlush(records);

    // 返回成功响应
    return {
      status: "success",
      message: "问题状态已成功更新",
      success: true,
    };
  });
