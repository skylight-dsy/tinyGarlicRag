import { TRPCError } from "@trpc/server";
import { procedure, router } from "src/server/trpc/def";
import { Readable } from "stream";
import { z } from "zod";

// 定义输入模式
export const ChatInputSchema = z.object({
  query: z.string(),
  knowledge_base_name: z.string().optional().default("PKU0523"),
  stream: z.boolean().optional().default(true),
  history: z.array(z.any()).optional().default([]),
  temperature: z.number().optional().default(0.1),
  max_tokens: z.number().optional().default(30000),
  username: z.string().optional().default("admin"),
  model_name: z.string().optional().default("gpt-4o"),
  prompt_name: z.string().optional().default("disallow_thinking"),
});

// 创建 chat 路由器
export const chatRouter = router({
  fetchChat: procedure
    .meta({
      openapi: {
        method: "POST",
        path: "/chat/zcfl",
        tags: ["chat"],
        summary: "向外部服务发送聊天请求并流式返回响应",
      },
    })
    .input(ChatInputSchema)
    .output(z.any()) // 使用 `any` 作为输出模式，因为流没有明确的固定结构
    .mutation(async ({ input, ctx }) => {
      const url = "http://10.129.227.177:7861/chat/zcfl_base_chat";
      const controller = new AbortController();

      // 创建流
      const chatStream = new Readable({
        read() {},
      });

      try {
        // 向外部服务发送 POST 请求
        const response = await fetch(url, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            query: input.query,
            knowledge_base_name: input.knowledge_base_name,
            stream: input.stream,
            history: input.history,
            temperature: input.temperature,
            max_tokens: input.max_tokens,
            username: input.username,
            model_name: input.model_name,
            prompt_name: input.prompt_name,
          }),
          signal: controller.signal,
        });

        if (!response.ok || response.body === null) {
          throw new TRPCError({
            code: "BAD_REQUEST",
            message: `请求失败: ${response.statusText}`,
          });
        }

        // 使用读取器解析流数据
        const reader = response.body.getReader();
        const decoder = new TextDecoder("utf-8");
        let buffer = "";

        // 读取流数据并推送到 `chatStream`
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;

          buffer += decoder.decode(value, { stream: true });

          // 查找换行符作为分界点
          let boundary = buffer.indexOf("\n");

          while (boundary !== -1) {
            const jsonString = buffer.slice(0, boundary).trim();
            if (jsonString.startsWith("data: ")) {
              try {
                const jsonData = JSON.parse(jsonString.slice(6));
                const answer = jsonData.answer || "";
                chatStream.push(answer); // 将数据流推送给前端
              } catch (error) {
                console.error("Error parsing JSON:", error);
              }
            }
            buffer = buffer.slice(boundary + 1);
            boundary = buffer.indexOf("\n");
          }
        }
        console.log(chatStream);

        chatStream.push(null); // 结束流
      } catch (error) {
        chatStream.emit("error", error);
        const errorMessage = error instanceof Error ? error.message : String(error);

        if (errorMessage === "AbortError") {
          chatStream.push("请求被中止");
        } else {
          chatStream.push("请求出错");
        }

        chatStream.push(null); // 结束流
      }

      return new Promise((resolve) => {
        ctx.res.setHeader("Content-Type", "text/event-stream");
        chatStream.pipe(ctx.res);
        chatStream.on("end", resolve);
      });
    }),
});
