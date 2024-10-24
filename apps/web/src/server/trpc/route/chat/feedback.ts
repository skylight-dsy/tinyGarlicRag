import { TRPCError } from "@trpc/server";
import { authProcedure } from "src/server/trpc/procedure/base";
import { z } from "zod";

// 定义反馈输入模式
export const FeedbackInput = z.object({
  query: z.string(),
  answer: z.string(),
  feedback: z.number(),
  username: z.string().optional().default("admin"),
  knowledge_base_name: z.string(),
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
  .mutation(async ({ input }) => {
    const { query, answer, feedback, username, knowledge_base_name } = input;
    const url = new URL("http://10.129.227.177:7861/chat/gather_feedback");

    try {
      // 向外部后端发送 POST 请求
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
          knowledge_base_name,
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
