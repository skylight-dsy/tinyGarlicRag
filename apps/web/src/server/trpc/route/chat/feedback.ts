import { EntityManager } from "@mikro-orm/core";
import { TRPCError } from "@trpc/server";
import { KnowledgeBase } from "src/server/db/entities/knowledgeBase"; // 引用 KnowledgeBase 实体
import { SatisfactoryQuestion } from "src/server/db/entities/satisfactoryQuestion"; // 引用 SatisfactoryQuestion 实体
import { User } from "src/server/db/entities/user"; // 引用 User 实体
import { authProcedure } from "src/server/trpc/procedure/base";
import { forkEntityManager } from "src/utils/get-orm"; // 获取 EntityManager
import { REMOTE_URL } from "src/utils/processEnv";
import { z } from "zod";

// 定义反馈输入模式
export const FeedbackInput = z.object({
  query: z.string(),
  answer: z.string(),
  feedback: z.number(),
  username: z.string().optional().default("admin"),
  knowledgeBaseID: z.number(),
});

// 定义反馈响应模式
export const FeedbackResponseSchema = z.object({
  status: z.string(),
  message: z.string(),
});

// 使用 `authProcedure` 创建路由器
export const sendFeedback = authProcedure
  .meta({
    openapi: {
      method: "POST",
      path: "/feedback/send",
      tags: ["feedback"],
      summary: "发送反馈信息",
    },
  })
  .input(FeedbackInput)
  .output(FeedbackResponseSchema)
  .mutation(async ({ input, ctx: { user } }) => {
    const { query, answer, feedback, username, knowledgeBaseID } = input;

    // 获取 EntityManager
    const em: EntityManager = await forkEntityManager();

    try {
      // 获取知识库信息
      const knowledgeBase = await em.findOne(KnowledgeBase, { id: knowledgeBaseID });
      if (!knowledgeBase) {
        throw new TRPCError({
          message: "知识库不存在",
          code: "BAD_REQUEST",
        });
      }

      // 获取用户信息
      const foundUser = await em.findOne(User, { name: username });
      if (!foundUser) {
        throw new TRPCError({
          message: "用户未找到",
          code: "BAD_REQUEST",
        });
      }

      // 保存满意的问题反馈
      const satisfactoryQuestion = new SatisfactoryQuestion({
        user: foundUser,
        question: query,
        satisfactoryAnswer: answer,
        knowledgeBase: knowledgeBase,
        feedbackTime: new Date(),
        isProcessed: false, // 反馈未处理
      });

      // 将反馈保存到数据库
      await em.persistAndFlush(satisfactoryQuestion);

      // 调用外部接口，发送反馈
      const url = new URL(REMOTE_URL + "/chat/gather_feedback");

      const response = await fetch(url.toString(), {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          query,
          answer,
          feedback,
          username,
          knowledge_base_name: knowledgeBase.name, // 假设使用 KnowledgeBase 实体的 `name` 字段
        }),
      });

      if (!response.ok) {
        throw new TRPCError({
          message: `Error: ${response.statusText}`,
          code: "BAD_REQUEST",
        });
      }

      const data = await response.json();

      return {
        status: "success",
        message: data.message || "反馈已成功提交",
      };
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : String(error);

      throw new TRPCError({
        message: `Internal Server Error: ${errorMessage}`,
        code: "INTERNAL_SERVER_ERROR",
      });
    }
  });
