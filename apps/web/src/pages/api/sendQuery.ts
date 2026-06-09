// pages/api/proxy-completion.ts

import type { NextApiRequest, NextApiResponse } from "next";
import { KnowledgeBaseLLM } from "src/server/db/entities/knowledgeBaseLLM";
import { Model } from "src/server/db/entities/model";
import { ModelUsageLog } from "src/server/db/entities/modelUsageLog";
import { OperationLog } from "src/server/db/entities/operationLog";
import { UserConversations } from "src/server/db/entities/userConversations";
import { requireAuth } from "src/utils/auth/verifyTokenApi";
import { forkEntityManager } from "src/utils/getOrm";

// 字符级粗估：CN/EN 混合按 2 字符 ≈ 1 token，仅在 upstream 未返回 usage 时兜底
const estimateTokens = (text: string) => (text ? Math.ceil(text.length / 2) : 0);

function extractUsageFromChunk(jsonData: any): {
  total?: number;
  prompt?: number;
  completion?: number;
} | null {
  const candidates = [jsonData?.usage, jsonData?.data?.usage];
  for (const u of candidates) {
    if (u && typeof u === "object") {
      const total = u.total_tokens ?? u.totalTokens;
      const prompt = u.prompt_tokens ?? u.promptTokens ?? u.input_tokens;
      const completion = u.completion_tokens ?? u.completionTokens ?? u.output_tokens;
      if (total != null || prompt != null || completion != null) {
        return {
          total: typeof total === "number" ? total : undefined,
          prompt: typeof prompt === "number" ? prompt : undefined,
          completion: typeof completion === "number" ? completion : undefined,
        };
      }
    }
  }
  const flatTotal = jsonData?.data?.total_tokens ?? jsonData?.total_tokens;
  const flatPrompt = jsonData?.data?.prompt_tokens ?? jsonData?.prompt_tokens;
  const flatCompletion = jsonData?.data?.completion_tokens ?? jsonData?.completion_tokens;
  if (flatTotal != null || flatPrompt != null || flatCompletion != null) {
    return {
      total: typeof flatTotal === "number" ? flatTotal : undefined,
      prompt: typeof flatPrompt === "number" ? flatPrompt : undefined,
      completion: typeof flatCompletion === "number" ? flatCompletion : undefined,
    };
  }
  return null;
}

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  const start = Date.now();
  const em = await forkEntityManager();
  const ip = (req.headers["x-forwarded-for"] || req.socket.remoteAddress) as string;

  // 1. Token 验证（使用公共函数）
  const auth = await requireAuth(req, res);
  if (!auth) return;

  const { user, userId } = auth;

  try {
    // 2. 检查 POST
    if (req.method !== "POST") {
      res.status(405).json({ error: "Method Not Allowed" });
      return;
    }

    // 3. 获取请求参数
    const { conversation_id, messages, api_key, history } = req.body;

    // 🔧 参数类型检查
    if (!conversation_id || typeof conversation_id !== "string") {
      res.status(400).json({ error: "缺少必要参数: conversation_id 或格式不正确" });
      return;
    }

    if (!messages || !Array.isArray(messages)) {
      res.status(400).json({ error: "缺少必要参数: messages 必须是数组" });
      return;
    }

    if (!api_key || typeof api_key !== "string") {
      res.status(400).json({ error: "缺少必要参数: api_key 或格式不正确" });
      return;
    }

    if (history && !Array.isArray(history)) {
      res.status(400).json({ error: "参数类型错误: history 必须是数组" });
      return;
    }

    console.log(`[proxy-completion] 用户${userId} 发起 AI 完成请求, 对话ID: ${conversation_id}`);

    // 4. 调用远程 API
    const response = await fetch(`${process.env.REMOTE_URL}/v1/api/completion`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${api_key}`,
      },
      body: JSON.stringify({
        conversation_id,
        messages: [...(history || []), ...messages],
      }),
    });

    if (!response.ok) {
      throw new Error(`远程 API 请求失败: ${response.statusText}`);
    }

    // 5. 设置 SSE 响应头
    res.setHeader("Content-Type", "text/event-stream");
    res.setHeader("Cache-Control", "no-cache");
    res.setHeader("Connection", "keep-alive");

    const reader = response.body?.getReader();
    if (!reader) {
      throw new Error("无法读取远程响应流");
    }

    const decoder = new TextDecoder("utf-8");
    let previousChunk = ""; // 用于存储上一条已发送的 chunk
    let chunkCount = 0;

    // token 统计：累积 answer，并从任一 chunk 抓 upstream 的 usage
    let latestAnswer = "";
    let upstreamUsage: { total?: number; prompt?: number; completion?: number } | null = null;

    // 6. 读取并直接传输数据
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      // 解码当前的 chunk
      let chunk = decoder.decode(value, { stream: true });

      // 正则替换，去除 ##num$ 格式的字符串
      chunk = chunk.replace(/##\d+\$\$/g, "");

      // 检查是否以 "data" 开头
      if (!chunk.trim().startsWith("data:")) {
        // 如果不以 "data" 开头，拼接上一条已发送的 chunk
        chunk = previousChunk + chunk;
      }

      // 检查消息是否以 } 结尾
      if (!chunk.trim().endsWith("}")) {
        // 如果不是以 } 结尾，跳过这一条消息
        previousChunk = chunk; // 更新上一条 chunk
        continue; // 跳过当前循环
      }

      // 更新上一条 chunk
      previousChunk = chunk;
      chunkCount++;

      // 尝试解析当前 chunk，提取 answer 与 usage（解析失败不影响转发）
      try {
        const payload = chunk.trim().slice(5).trim(); // 去掉 "data:"
        const jsonData = JSON.parse(payload);
        if (typeof jsonData?.data?.answer === "string") {
          latestAnswer = jsonData.data.answer;
        }
        const usage = extractUsageFromChunk(jsonData);
        if (usage) upstreamUsage = usage;
      } catch {
        // 单条解析失败不阻塞，继续转发
      }

      // 将数据按 Event Stream 格式写入响应
      res.write(`${chunk}\n\n`);

      // 🔧 使用类型断言调用 flush
      const resWithFlush = res as any;
      if (typeof resWithFlush.flush === "function") {
        resWithFlush.flush();
      }
    }

    // 6.5 用量统计：通过 conversation_id 反查到模型并累计
    // 失败不影响主流程（聊天已经成功转发）
    try {
      const conversation = await em.findOne(UserConversations, {
        conversationId: conversation_id,
        user: user,
      }, { populate: ["knowledgeBase"]});

      if (conversation?.knowledgeBase) {
        const kbLLM = await em.findOne(KnowledgeBaseLLM, {
          knowledgeBase: conversation.knowledgeBase,
        });

        if (kbLLM?.llmId) {
          const userModel = await em.findOne(Model, {
            modelName: kbLLM.llmId,
            user: user,
            isDeleted: false,
          });

          if (userModel) {
            // 优先使用 upstream 上报的 usage；否则用字符级估算
            const promptText = [
              ...(history || []),
              ...messages,
            ]
              .map((m: any) => (typeof m?.content === "string" ? m.content : ""))
              .join("\n");

            const promptTokens = upstreamUsage?.prompt ?? estimateTokens(promptText);
            const completionTokens = upstreamUsage?.completion ?? estimateTokens(latestAnswer);
            const totalTokens = upstreamUsage?.total ?? (promptTokens + completionTokens);

            if (totalTokens > 0) {
              userModel.tokenUsage += totalTokens;
              userModel.invokeTimes += 1;

              const today = new Date();
              today.setHours(0, 0, 0, 0);

              let usageLog = await em.findOne(ModelUsageLog, {
                model: userModel,
                date: today,
              });

              if (usageLog) {
                usageLog.tokenUsage += totalTokens;
                usageLog.inputTokens += promptTokens;
                usageLog.outputTokens += completionTokens;
                usageLog.invokeTimes += 1;
              } else {
                usageLog = new ModelUsageLog({
                  model: userModel,
                  date: today,
                  tokenUsage: totalTokens,
                  inputTokens: promptTokens,
                  outputTokens: completionTokens,
                  invokeTimes: 1,
                });
                em.persist(usageLog);
              }
              await em.flush();
            }
          }
        }
      }
    } catch (usageErr) {
      console.error("[proxy-completion] 用量统计写入失败:", usageErr);
    }

    // 7. 操作日志 - 成功
    const durationMs = Date.now() - start;
    const operationLog = new OperationLog({
      path: "智能体对话问答",
      type: "create",
      input: `conversation_id: ${conversation_id}, messages: ${messages.length}, chunks: ${chunkCount}`,
      output: "成功",
      durationMs,
      status: "OK",
      ip: ip || "unknown",
      operator: user,
      timestamp: new Date(),
    });
    await em.persistAndFlush(operationLog);

    res.end();

  } catch (error: any) {
    console.error("AI 完成请求处理异常：", error);

    // 8. 操作日志 - 失败
    const durationMs = Date.now() - start;
    const conversationIdStr = typeof req.body?.conversation_id === "string"
      ? req.body.conversation_id
      : "[unknown]";

    const operationLog = new OperationLog({
      path: "智能体对话问答",
      type: "create",
      input: `conversation_id: ${conversationIdStr}`,
      output: error.message,
      durationMs,
      status: "NOT-OK",
      ip: ip || "unknown",
      operator: user,
      timestamp: new Date(),
    });

    try {
      await em.persistAndFlush(operationLog);
    } catch (logError) {
      console.error("日志记录失败：", logError);
    }

    // 如果响应还没有发送，返回错误
    if (!res.headersSent) {
      res.status(500).json({ error: error.message || "AI 请求失败" });
    } else {
      res.end();
    }
  }
}
