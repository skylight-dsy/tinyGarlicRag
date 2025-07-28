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

// 定义输入模式
export const SubmitAnswerSchema = z.object({
  question: z.string().min(1, "问题不能为空"),
  answer: z.string().min(1, "答案不能为空"),
  kbName: z.string().min(1, "智能体名称不能为空"),
  source: z.string().optional(),
});

// 定义返回数据类型
interface UploadFileResponse {
  data: {
    id: string; // 文件 ID
    location: string; // 文件位置
  };
  retcode: number; // 返回码，0 表示成功
  retmsg: string; // 返回消息
}

const getBeijingTimeFileName = (question) => {
  const utcDate = new Date(); // 获取当前UTC时间
  const beijingDate = new Date(utcDate.getTime() + 8 * 60 * 60 * 1000); // 添加8小时转换为北京时间
  const timeString = beijingDate.toISOString().replace(/[:-]|\.\d{3}|[TZ]/g, ""); // 格式化时间字符串

  // 截断question
  const MAX_QUESTION_LENGTH = 30;
  let shortQuestion = question.slice(0, MAX_QUESTION_LENGTH);
  // 替换掉不适合文件名的字符
  shortQuestion = shortQuestion.replace(/[\\/:*?"<>|]/g, "");

  // 加hash
  const hash = crypto.createHash("md5").update(question).digest("hex").slice(0, 8);

  const answerFileName = `${shortQuestion}-${hash}-${timeString}.txt`;
  return answerFileName;
};
// 定义响应模式
export const SubmitAnswerResponseSchema = z.object({
  status: z.string(),
  message: z.string(),
  success: z.boolean(),
});

// 创建提交答案并上传文件的路由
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

    // 将问题和答案生成 .txt 文件
    const answerFileName = getBeijingTimeFileName(input.question);
    const answerFilePath = path.join("/tmp", answerFileName);
    const fileContent = `问题: ${input.question}\n\n答案: ${input.answer}`;

    try {
      // 写入文件
      fs.writeFileSync(answerFilePath, fileContent, { encoding: "utf-8" });
    } catch (err) {
      const error = err as Error;
      throw new TRPCError({
        code: "INTERNAL_SERVER_ERROR",
        message: `文件创建失败: ${error.message}`,
      });
    }

    // 读取文件内容并转化为 Buffer
    const fileBuffer = fs.readFileSync(answerFilePath);

    const knowledgeBase = await em.findOne(KnowledgeBase, { name: input.kbName });

    // 创建 FormData 实例
    const formData = new FormData();
    formData.append("file", fileBuffer, answerFileName);
    formData.append("kb_id", knowledgeBase?.knowledgeBaseId);
    formData.append("run", 1);

    // 设置上传接口的请求头
    const headers = {
      Authorization: "Bearer ragflow-NlYWJiYzk2YzY4NDExZWY4NjNhMDA1MD",
      ...formData.getHeaders(),
    };

    // 调用远程后端的上传文件接口
    const remoteResponse = await fetch(process.env.REMOTE_URL + "/v1/api/document/upload", {
      method: "POST",
      headers: headers,
      body: formData,
    });

    const uploadData = (await remoteResponse.json()) as UploadFileResponse;

    // 检查返回的数据
    if (uploadData.retcode !== 0) {
      throw new TRPCError({
        code: "INTERNAL_SERVER_ERROR",
        message: `文件上传失败: ${uploadData.retmsg}`,
      });
    }

    // 异步更新数据库
    if (input.source === "noAnswer" || input.source === "mentionedQuestion" ||
      input.source === "userSatisfaction" || input.source === "userDissatisfaction") {
      (async () => {
        try {
          // 查找智能体实体
          const knowledgeBase = await em.findOne(KnowledgeBase, { name: input.kbName });
          if (!knowledgeBase) {
            console.warn("未找到对应的智能体，无法更新状态");
            return;
          }

          if (input.source === "noAnswer") {
            // 更新 `UnansweredQuestion` 表的 `isProcessed` 状态
            const unansweredQuestion = await em.findOne(UnansweredQuestion, {
              question: input.question,
              knowledgeBase: knowledgeBase,
              isProcessed: false, // 仅处理未处理的记录
            });

            if (unansweredQuestion) {
              unansweredQuestion.isProcessed = true; // 标记为已处理
              unansweredQuestion.createdAt = new Date();
              await em.persistAndFlush(unansweredQuestion);
            } else {
              console.warn("未找到匹配的未处理问题记录");
            }
          }

          if (input.source === "mentionedQuestion") {
            // 更新 `UserConversations` 表的 `isProcessed` 状态及答案
            const userConversation = await em.findOne(UserConversations, {
              question: input.question,
              knowledgeBase: knowledgeBase,
              isProcessed: false, // 仅处理未处理的记录
            });

            if (userConversation) {
              userConversation.isProcessed = true; // 标记为已处理
              userConversation.answer = input.answer; // 更新答案
              userConversation.createTime = new Date();
              await em.persistAndFlush(userConversation);
              console.log("成功更新 `UserConversations` 的 isProcessed 状态及答案");
            } else {
              console.warn("未找到匹配的 `UserConversations` 记录");
            }
          }

          // 新增逻辑：根据 source 更新满意和不满意表
          if (input.source === "userSatisfaction") {
            // 查找是否存在未处理的满意问题记录
            const satisfactoryQuestion = await em.findOne(SatisfactoryQuestion, {
              question: input.question,
              knowledgeBase: knowledgeBase,
              isProcessed: false, // 仅处理未处理的记录
            });

            if (satisfactoryQuestion) {
              satisfactoryQuestion.isProcessed = true; // 标记为已处理
              satisfactoryQuestion.satisfactoryAnswer = input.answer; // 更新满意的答案
              satisfactoryQuestion.feedbackTime = new Date();
              await em.persistAndFlush(satisfactoryQuestion);
            } else {
              console.warn("未找到匹配的未处理满意问题记录");
            }
          }

          if (input.source === "userDissatisfaction") {
            // 查找是否存在未处理的不满意问题记录
            const unsatisfactoryAnswer = await em.findOne(UnsatisfactoryAnswer, {
              question: input.question,
              knowledgeBase: knowledgeBase,
              isProcessed: false, // 仅处理未处理的记录
            });

            if (unsatisfactoryAnswer) {
              unsatisfactoryAnswer.isProcessed = true; // 标记为已处理
              unsatisfactoryAnswer.unsatisfactoryAnswer = input.answer; // 更新不满意的答案
              unsatisfactoryAnswer.feedbackTime = new Date();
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

    // 返回成功响应
    return {
      status: "success",
      message: `答案已成功上传到智能体，文件 ID: ${uploadData.data.id}`,
      success: true,
    };
  });
