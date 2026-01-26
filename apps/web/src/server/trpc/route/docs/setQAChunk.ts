import { EntityManager } from "@mikro-orm/core";
import { TRPCError } from "@trpc/server";
import crypto from "crypto";
import FormData from "form-data";
import fs from "fs";
import fetch from "node-fetch";
import path from "path";
import { UnsatisfactoryAnswer } from "src/server/db/entities/dislikeQuestion";
import { KnowledgeBase } from "src/server/db/entities/knowledgeBase";
import { UnansweredQuestion } from "src/server/db/entities/noAnswerQuestion";
import { SatisfactoryQuestion } from "src/server/db/entities/satisfactoryQuestion";
import { UserConversations } from "src/server/db/entities/userConversations";
import { libraryAdminAuthProcedure } from "src/server/trpc/procedure/base";
import { forkEntityManager } from "src/utils/getOrm";
import { z } from "zod";

// 输入/输出模式
export const SubmitAnswerSchema = z.object({
  questionId: z.number().optional(),
  question: z.string().min(1, "问题不能为空"),
  answer: z.string().min(1, "答案不能为空"),
  kbName: z.string().min(1, "智能体名称不能为空"),
  source: z.string().optional(),
});

export const SubmitAnswerResponseSchema = z.object({
  status: z.string(),
  message: z.string(),
  success: z.boolean(),
});

// 文件名生成
const getBeijingTimeFileName = (question: string): string => {
  const utcDate = new Date();
  const beijingDate = new Date(utcDate.getTime() + 8 * 60 * 60 * 1000);
  const timeString = beijingDate.toISOString().replace(/[:-]|\.\d{3}|[TZ]/g, "");
  const MAX_QUESTION_LENGTH = 30;
  let shortQuestion = question.slice(0, MAX_QUESTION_LENGTH);
  shortQuestion = shortQuestion.replace(/[\\/:*?"<>|]/g, "");
  const hash = crypto.createHash("md5").update(question).digest("hex").slice(0, 8);
  return `${shortQuestion}-${hash}-${timeString}.txt`;
};

// 更新问题处理状态的辅助函数
const updateQuestionStatus = async (
  em: EntityManager,
  questionId: number,
  source: string,
  knowledgeBase: KnowledgeBase,
  newAnswer: string,
): Promise<void> => {
  switch (source) {
    case "noAnswer": {
      const unansweredQuestion = await em.findOne(UnansweredQuestion, {
        id: questionId,
        knowledgeBase: knowledgeBase,
      });

      if (unansweredQuestion) {
        unansweredQuestion.isProcessed = true;
        unansweredQuestion.createdAt = new Date();
        unansweredQuestion.expertAnswer = newAnswer;
        await em.persistAndFlush(unansweredQuestion);
      }
      break;
    }

    case "mentionedQuestion": {
      const userConversation = await em.findOne(UserConversations, {
        id: questionId,
        knowledgeBase: knowledgeBase,
      });

      if (userConversation) {
        userConversation.isProcessed = true;
        userConversation.createTime = new Date();
        userConversation.answer = newAnswer;
        userConversation.expertAnswer = newAnswer;
        await em.persistAndFlush(userConversation);
      }
      break;
    }

    case "userSatisfaction": {
      const satisfactoryQuestion = await em.findOne(SatisfactoryQuestion, {
        id: questionId,
        knowledgeBase: knowledgeBase,
      });

      if (satisfactoryQuestion) {
        satisfactoryQuestion.isProcessed = true;
        satisfactoryQuestion.feedbackTime = new Date();
        satisfactoryQuestion.satisfactoryAnswer = newAnswer;
        satisfactoryQuestion.expertAnswer = newAnswer;
        await em.persistAndFlush(satisfactoryQuestion);
      }
      break;
    }

    case "userDissatisfaction": {
      const unsatisfactoryAnswer = await em.findOne(UnsatisfactoryAnswer, {
        id: questionId,
        knowledgeBase: knowledgeBase,
      });

      if (unsatisfactoryAnswer) {
        unsatisfactoryAnswer.isProcessed = true;
        unsatisfactoryAnswer.feedbackTime = new Date();
        unsatisfactoryAnswer.unsatisfactoryAnswer = newAnswer;
        unsatisfactoryAnswer.expertAnswer = newAnswer;
        await em.persistAndFlush(unsatisfactoryAnswer);
      }
      break;
    }
  }
};

export const submitAnswerMethod = libraryAdminAuthProcedure
  .meta({
    openapi: {
      method: "POST",
      path: "/answer/submit",
      tags: ["answer"],
      summary: "提交答案并上传到智能体",
    },
  })
  .input(SubmitAnswerSchema)
  .output(SubmitAnswerResponseSchema)
  .mutation(async ({ input }) => {
    const em: EntityManager = await forkEntityManager();

    // 查找智能体
    const knowledgeBase = await em.findOne(KnowledgeBase, { name: input.kbName });

    if (!knowledgeBase) {
      throw new TRPCError({
        code: "NOT_FOUND",
        message: "未找到对应的智能体",
      });
    }

    // 生成 .txt 文件
    const answerFileName = getBeijingTimeFileName(input.question);
    const answerFilePath = path.join("/tmp", answerFileName);
    const fileContent = `问题: ${input.question}\n\n答案: ${input.answer}`;

    try {
      fs.writeFileSync(answerFilePath, fileContent, { encoding: "utf-8" });
    } catch (err) {
      throw new TRPCError({
        code: "INTERNAL_SERVER_ERROR",
        message: `文件创建失败: ${(err as Error).message}`,
      });
    }

    let uploadData: {
      data: { id: string; location: string };
      retcode: number;
      retmsg: string;
    };

    try {
      const fileBuffer = fs.readFileSync(answerFilePath);

      const formData = new FormData();
      formData.append("file", fileBuffer, answerFileName);
      formData.append("kb_id", knowledgeBase.knowledgeBaseId);
      formData.append("run", 1);

      const headers = {
        Authorization: "Bearer ragflow-NlYWJiYzk2YzY4NDExZWY4NjNhMDA1MD",
        ...formData.getHeaders(),
      };

      const remoteResponse = await fetch(process.env.REMOTE_URL + "/v1/api/document/upload", {
        method: "POST",
        headers: headers,
        body: formData,
      });

      uploadData = (await remoteResponse.json()) as {
        data: { id: string; location: string };
        retcode: number;
        retmsg: string;
      };

      if (uploadData.retcode !== 0) {
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: `文件上传失败: ${uploadData.retmsg}`,
        });
      }
    } finally {
      // 清理临时文件
      try {
        if (fs.existsSync(answerFilePath)) {
          fs.unlinkSync(answerFilePath);
        }
      } catch {
        // 忽略清理错误
      }
    }

    // 更新问题处理状态
    const validSources = ["noAnswer", "mentionedQuestion", "userSatisfaction", "userDissatisfaction"];

    if (input.questionId && input.source && validSources.includes(input.source)) {
      try {
        await updateQuestionStatus(
          em,
          input.questionId,
          input.source,
          knowledgeBase,
          input.answer,
        );
      } catch (err) {
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: `更新问题状态失败: ${(err as Error).message}`,
        });
      }
    }

    return {
      status: "success",
      message: `答案已成功上传到智能体，文件 ID: ${uploadData.data.id}`,
      success: true,
    };
  });
