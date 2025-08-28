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
const getBeijingTimeFileName = (question) => {
  const utcDate = new Date();
  const beijingDate = new Date(utcDate.getTime() + 8 * 60 * 60 * 1000);
  const timeString = beijingDate.toISOString().replace(/[:-]|\.\d{3}|[TZ]/g, "");
  const MAX_QUESTION_LENGTH = 30;
  let shortQuestion = question.slice(0, MAX_QUESTION_LENGTH);
  shortQuestion = shortQuestion.replace(/[\\/:*?"<>|]/g, "");
  const hash = crypto.createHash("md5").update(question).digest("hex").slice(0, 8);
  return `${shortQuestion}-${hash}-${timeString}.txt`;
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

    const fileBuffer = fs.readFileSync(answerFilePath);
    const knowledgeBase = await em.findOne(KnowledgeBase, { name: input.kbName });

    const formData = new FormData();
    formData.append("file", fileBuffer, answerFileName);
    formData.append("kb_id", knowledgeBase?.knowledgeBaseId);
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

    const uploadData = (await remoteResponse.json()) as {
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

    // 只更新 expertAnswer 字段（不再更新 answer 字段）
    if (
      input.source === "noAnswer" ||
      input.source === "mentionedQuestion" ||
      input.source === "userSatisfaction" ||
      input.source === "userDissatisfaction"
    ) {
      (async () => {
        try {
          const knowledgeBase = await em.findOne(KnowledgeBase, { name: input.kbName });
          if (!knowledgeBase) {
            console.warn("未找到对应的智能体，无法更新状态");
            return;
          }

          if (input.source === "noAnswer") {
            const unansweredQuestion = await em.findOne(UnansweredQuestion, {
              question: input.question,
              knowledgeBase: knowledgeBase,
              isProcessed: false,
            });

            if (unansweredQuestion) {
              unansweredQuestion.isProcessed = true;
              unansweredQuestion.createdAt = new Date();
              unansweredQuestion.expertAnswer = input.answer; // 只更新专家答案
              await em.persistAndFlush(unansweredQuestion);
            } else {
              console.warn("未找到匹配的未处理问题记录");
            }
          }

          if (input.source === "mentionedQuestion") {
            const userConversation = await em.findOne(UserConversations, {
              question: input.question,
              knowledgeBase: knowledgeBase,
              isProcessed: false,
            });

            if (userConversation) {
              userConversation.isProcessed = true;
              userConversation.createTime = new Date();
              userConversation.expertAnswer = input.answer; // 只更新专家答案
              await em.persistAndFlush(userConversation);
              console.log("成功更新 UserConversations 的 isProcessed 状态及专家答案");
            } else {
              console.warn("未找到匹配的 UserConversations 记录");
            }
          }

          if (input.source === "userSatisfaction") {
            const satisfactoryQuestion = await em.findOne(SatisfactoryQuestion, {
              question: input.question,
              knowledgeBase: knowledgeBase,
              isProcessed: false,
            });

            if (satisfactoryQuestion) {
              satisfactoryQuestion.isProcessed = true;
              satisfactoryQuestion.feedbackTime = new Date();
              satisfactoryQuestion.expertAnswer = input.answer; // 只更新专家答案
              await em.persistAndFlush(satisfactoryQuestion);
            } else {
              console.warn("未找到匹配的未处理满意问题记录");
            }
          }

          if (input.source === "userDissatisfaction") {
            const unsatisfactoryAnswer = await em.findOne(UnsatisfactoryAnswer, {
              question: input.question,
              knowledgeBase: knowledgeBase,
              isProcessed: false,
            });

            if (unsatisfactoryAnswer) {
              unsatisfactoryAnswer.isProcessed = true;
              unsatisfactoryAnswer.feedbackTime = new Date();
              unsatisfactoryAnswer.expertAnswer = input.answer; // 只更新专家答案
              await em.persistAndFlush(unsatisfactoryAnswer);
            } else {
              console.warn("未找到匹配的未处理不满意问题记录");
            }
          }
        } catch (err) {
          console.error("更新问题状态时出错:", err);
        }
      })();
    }

    return {
      status: "success",
      message: `答案已成功上传到智能体，文件 ID: ${uploadData.data.id}`,
      success: true,
    };
  });
