// pages/api/proxy-stream.ts

import type { NextApiRequest, NextApiResponse } from "next";
import { Model } from "src/server/db/entities/model";
import { ModelUsageLog } from "src/server/db/entities/modelUsageLog";
import { OperationLog } from "src/server/db/entities/operationLog";
import { buildChatCompletionBody } from "src/server/modelRequestAdapter";
import { requireAuth } from "src/utils/auth/verifyTokenApi";
import { decryptApiKey } from "src/utils/encryption";
import { forkEntityManager } from "src/utils/getOrm";

export const config = {
  api: {
    bodyParser: false,
  },
};

function sendErrorAsStream(res: NextApiResponse, errorMessage: string) {
  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache, no-transform");
  res.setHeader("Connection", "keep-alive");
  res.setHeader("X-Accel-Buffering", "no");

  const errorChunk = {
    id: "error",
    object: "chat.completion.chunk",
    created: Math.floor(Date.now() / 1000),
    model: "system",
    choices: [
      {
        index: 0,
        delta: {
          content: `⚠️ ${errorMessage}`,
        },
        finish_reason: null,
      },
    ],
  };

  const doneChunk = {
    id: "error",
    object: "chat.completion.chunk",
    created: Math.floor(Date.now() / 1000),
    model: "system",
    choices: [
      {
        index: 0,
        delta: {},
        finish_reason: "stop",
      },
    ],
  };

  res.write(`data: ${JSON.stringify(errorChunk)}\n\n`);
  res.write(`data: ${JSON.stringify(doneChunk)}\n\n`);
  res.write("data: [DONE]\n\n");

  const resWithFlush = res as any;
  if (typeof resWithFlush.flush === "function") {
    resWithFlush.flush();
  }

  res.end();
}

function parseRemoteError(responseText: string): string {
  try {
    const parsed = JSON.parse(responseText);
    if (parsed.error?.message) {
      return parsed.error.message;
    }
    if (parsed.message) {
      return parsed.message;
    }
    return responseText;
  } catch {
    return responseText || "未知错误";
  }
}

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  const start = Date.now();
  const em = await forkEntityManager();
  const ip = (req.headers["x-forwarded-for"] || req.socket.remoteAddress) as string;

  if (req.method !== "POST") {
    res.status(405).json({ error: "Method Not Allowed" });
    return;
  }

  const auth = await requireAuth(req, res);
  if (!auth) return;

  const { user } = auth;

  let chunkCount = 0;

  try {
    let rawBody = "";
    try {
      await new Promise<void>((resolve, reject) => {
        req.on("data", (chunk) => {
          rawBody += chunk;
          if (rawBody.length > 1024 * 1024 * 200) {
            res.status(413).json({ error: "Body too large" });
            req.destroy();
            reject(new Error("Body too large"));
          }
        });
        req.on("end", resolve);
        req.on("error", reject);
      });
    } catch {
      return;
    }

    let body;
    try {
      body = JSON.parse(rawBody);
    } catch {
      sendErrorAsStream(res, "请求参数格式错误，无法解析JSON");
      return;
    }

    const { conversation_id, messages, model } = body;

    if (!conversation_id || typeof conversation_id !== "string") {
      sendErrorAsStream(res, "缺少必要参数: conversation_id");
      return;
    }

    if (!messages || !Array.isArray(messages)) {
      sendErrorAsStream(res, "缺少必要参数: messages 必须是数组");
      return;
    }

    let apiUrl = process.env.NEXTCHAT_URL || "";
    let apiKey = process.env.API_KEY || "";
    let modelName = model;

    if (user) {
      // 优先查找用户自己的模型配置
      let matchedModel = await em.findOne(Model, {
        modelName: model,
        user: user,
        activate: true,
        isDeleted: false,
      });

      // 用户没有专属配置时，回退到任意同名激活模型（管理员统一配置的）
      if (!matchedModel) {
        matchedModel = await em.findOne(Model, {
          modelName: model,
          activate: true,
          isDeleted: false,
        });
      }

      if (matchedModel) {
        apiUrl = matchedModel.apiUrl;

        try {
          apiKey = decryptApiKey(matchedModel.apiKey);
        } catch {
          sendErrorAsStream(res, `API Key解密失败，请检查模型「${matchedModel.name}」的配置`);
          return;
        }
        modelName = matchedModel.modelName;
      }
    }

    if (!apiUrl) {
      sendErrorAsStream(res, "未配置API地址，请联系管理员");
      return;
    }

    if (!apiKey) {
      sendErrorAsStream(res, "未配置API Key，请联系管理员");
      return;
    }

    console.log("[sendQueryToModel] apiUrl:",
      apiUrl, "| model:", modelName, "| userModel found:", !!(user && apiUrl !== process.env.NEXTCHAT_URL));

    // 通过 URL 判断消息体格式：/v1/messages 使用 Anthropic 格式，其他使用 OpenAI 格式
    const isAnthropicEndpoint = apiUrl.includes("api.anthropic.com") || apiUrl.endsWith("/v1/messages");

    let requestBody: Record<string, unknown>;
    if (isAnthropicEndpoint) {
      const systemMessage = messages.find((m: { role: string }) => m.role === "system");
      const nonSystemMessages = messages.filter((m: { role: string }) => m.role !== "system");
      requestBody = {
        model: modelName,
        messages: nonSystemMessages,
        stream: true,
        ...(systemMessage ? { system: systemMessage.content } : {}),
      };
    } else {
      requestBody = buildChatCompletionBody({
        messages,
        stream: true,
        model: modelName,
      });
    }

    // 鉴权头统一使用 Bearer Token，消息体格式通过 URL 区分
    const requestHeaders: Record<string, string> = {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    };
    if (isAnthropicEndpoint) {
      requestHeaders.Accept = "text/event-stream";
    }

    let response: Response;
    try {
      response = await fetch(apiUrl, {
        method: "POST",
        headers: requestHeaders,
        body: JSON.stringify(requestBody),
      });
    } catch (fetchError: any) {
      sendErrorAsStream(res, `无法连接到AI服务: ${fetchError.message}`);
      return;
    }

    if (!response.ok) {
      const errorBody = await response.text().catch(() => "无法读取响应体");
      const errorMessage = parseRemoteError(errorBody);
      sendErrorAsStream(res, `AI服务请求失败 (${response.status}): ${errorMessage}`);
      return;
    }

    const contentType = response.headers.get("content-type") || "";

    if (!contentType.includes("text/event-stream") && !contentType.includes("text/plain")) {
      const fullText = await response.text().catch(() => "无法读取响应体");
      const errorMessage = parseRemoteError(fullText);
      sendErrorAsStream(res, `AI服务返回错误: ${errorMessage}`);
      return;
    }

    res.setHeader("Content-Type", "text/event-stream");
    res.setHeader("Cache-Control", "no-cache, no-transform");
    res.setHeader("Connection", "keep-alive");
    res.setHeader("X-Accel-Buffering", "no");

    const reader = response.body?.getReader();
    if (!reader) {
      sendErrorAsStream(res, "无法读取AI服务的响应流");
      return;
    }

    const decoder = new TextDecoder("utf-8");
    let buffer = "";
    let totalTokens = 0;
    let promptTokens = 0;
    let completionTokens = 0;
    let fullResponseText = "";
    let currentEventType = "";

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      const decodedChunk = decoder.decode(value, { stream: true });
      fullResponseText += decodedChunk;
      buffer += decodedChunk;

      const lines = buffer.split("\n");
      buffer = lines.pop() || "";

      for (const line of lines) {
        const trimmed = line.trim();

        if (isAnthropicEndpoint && trimmed.startsWith("event:")) {
          currentEventType = trimmed.slice(6).trim();
          continue;
        }

        if (!trimmed.startsWith("data:")) continue;
        const jsonDataString = trimmed.slice(5).trim();

        try {
          const jsonData = JSON.parse(jsonDataString);

          if (isAnthropicEndpoint) {
            if (currentEventType === "message_start" && jsonData.message?.usage) {
              promptTokens = jsonData.message.usage.input_tokens || 0;
            } else if (currentEventType === "content_block_delta" && jsonData.delta?.type === "text_delta") {
              const chunk = {
                choices: [{ index: 0, delta: { content: jsonData.delta.text }, finish_reason: null }],
              };
              chunkCount++;
              res.write(`data: ${JSON.stringify(chunk)}\n\n`);
              const resWithFlush = res as any;
              if (typeof resWithFlush.flush === "function") resWithFlush.flush();
            } else if (currentEventType === "message_delta") {
              if (jsonData.usage) {
                completionTokens = jsonData.usage.output_tokens || 0;
                totalTokens = promptTokens + completionTokens;
              }
              if (jsonData.delta?.stop_reason) {
                const doneChunk = {
                  choices: [{ index: 0, delta: {}, finish_reason: "stop" }],
                };
                res.write(`data: ${JSON.stringify(doneChunk)}\n\n`);
              }
            }
          } else {
            if (jsonData.usage) {
              totalTokens = jsonData.usage.total_tokens || 0;
              promptTokens = jsonData.usage.prompt_tokens || 0;
              completionTokens = jsonData.usage.completion_tokens || 0;
            }

            if (jsonData.choices && jsonData.choices.length > 0) {
              chunkCount++;
              res.write(`data: ${JSON.stringify(jsonData)}\n\n`);

              const resWithFlush = res as any;
              if (typeof resWithFlush.flush === "function") {
                resWithFlush.flush();
              }
            }
          }
        } catch {
          buffer = jsonDataString;
        }
      }
    }

    if (chunkCount === 0 && fullResponseText.trim()) {
      const errorMessage = parseRemoteError(fullResponseText);
      if (!res.headersSent) {
        sendErrorAsStream(res, `AI服务返回异常: ${errorMessage}`);
        return;
      }
      const errorChunk = {
        id: "error",
        object: "chat.completion.chunk",
        created: Math.floor(Date.now() / 1000),
        model: "system",
        choices: [{
          index: 0,
          delta: { content: `\n\n⚠️ AI服务返回异常: ${errorMessage}` },
          finish_reason: "stop",
        }],
      };
      res.write(`data: ${JSON.stringify(errorChunk)}\n\n`);
    }

    // 更新模型的token使用量
    if (totalTokens > 0 && user) {
      try {
        const userModel = await em.findOne(Model, {
          modelName: model,
          user: user,
          activate: true,
          isDeleted: false,
        });

        if (userModel) {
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
      } catch (error) {
        console.error("更新token使用量失败:", error);
      }
    }

    // 操作日志 - 成功
    const durationMs = Date.now() - start;
    const operationLog = new OperationLog({
      path: "流式 API 代理",
      type: "query",
      input: `conversation_id: ${conversation_id}, messages: ${messages.length}, model: ${modelName}`,
      output: `成功传输 ${chunkCount} 个数据块, tokens: ${totalTokens}`,
      durationMs,
      status: "OK",
      ip: ip || "unknown",
      operator: user,
      timestamp: new Date(),
    });
    await em.persistAndFlush(operationLog);

    res.end();

  } catch (error: any) {
    console.error("流式请求处理异常：", error);

    if (!res.headersSent) {
      sendErrorAsStream(res, error.message || "AI请求处理异常，请稍后重试");
    } else {
      try {
        const errorChunk = {
          id: "error",
          object: "chat.completion.chunk",
          created: Math.floor(Date.now() / 1000),
          model: "system",
          choices: [{
            index: 0,
            delta: { content: `\n\n⚠️ 传输中断: ${error.message}` },
            finish_reason: "stop",
          }],
        };
        res.write(`data: ${JSON.stringify(errorChunk)}\n\n`);
      } catch (writeError) {
        console.error("写入错误信息失败:", writeError);
      }
      res.end();
    }

    // 操作日志 - 失败
    const durationMs = Date.now() - start;
    const operationLog = new OperationLog({
      path: "流式 API 代理",
      type: "query",
      input: "[stream-proxy]",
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
  }
}
