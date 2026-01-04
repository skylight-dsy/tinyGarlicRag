// pages/api/proxy-stream.ts

import type { NextApiRequest, NextApiResponse } from "next";
import { Model } from "src/server/db/entities/model";
import { ModelUsageLog } from "src/server/db/entities/modelUsageLog";
import { OperationLog } from "src/server/db/entities/operationLog";
import { requireAuth } from "src/utils/auth/verifyTokenApi";
import { decryptApiKey } from "src/utils/encryption";
import { forkEntityManager } from "src/utils/getOrm";

export const config = {
  api: {
    bodyParser: false, // 关闭 Next.js 默认的 bodyParser
  },
};

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  const start = Date.now();
  const em = await forkEntityManager();
  const ip = (req.headers["x-forwarded-for"] || req.socket.remoteAddress) as string;

  if (req.method !== "POST") {
    res.status(405).json({ error: "Method Not Allowed" });
    return;
  }

  // 1. Token 验证（使用公共函数）
  const auth = await requireAuth(req, res);
  if (!auth) return;

  const { user, userId } = auth;

  let chunkCount = 0;

  try {
    // 2. 手动读取大body
    let rawBody = "";
    try {
      await new Promise<void>((resolve, reject) => {
        req.on("data", (chunk) => {
          rawBody += chunk;
          // 可选：防止恶意大包
          if (rawBody.length > 1024 * 1024 * 200) {
            // 200MB
            res.status(413).json({ error: "Body too large" });
            req.destroy();
            reject(new Error("Body too large"));
          }
        });
        req.on("end", resolve);
        req.on("error", reject);
      });
    } catch (err) {
      return; // 已响应
    }

    // 3. 解析 JSON
    let body;
    try {
      body = JSON.parse(rawBody);
    } catch (e) {
      res.status(400).json({ error: "Invalid JSON" });
      return;
    }

    // 4. 获取参数
    const { conversation_id, messages, model, uploadedFiles, uploadResult } = body;

    // 🔧 参数验证
    if (!conversation_id || typeof conversation_id !== "string") {
      res.status(400).json({ error: "缺少必要参数: conversation_id" });
      return;
    }

    if (!messages || !Array.isArray(messages)) {
      res.status(400).json({ error: "缺少必要参数: messages 必须是数组" });
      return;
    }

    console.log(`[proxy-stream] 用户${userId} 发起流式请求, 对话ID: ${conversation_id}`);

    // 5. 默认配置
    let apiUrl = process.env.NEXTCHAT_URL || "";
    let apiKey = process.env.API_KEY || "";
    let modelName = model;

    // 6. 查找用户创建的模型
    if (user) {
      const userModel = await em.findOne(Model, {
        modelName: model,
        user: user,
        activate: true,
        isDeleted: false,
      });

      console.log("用户模型查询结果:", userModel);

      if (userModel) {
        // 使用用户模型的配置
        apiUrl = userModel.apiUrl;
        try {
          apiKey = decryptApiKey(userModel.apiKey);
        } catch (error) {
          console.error("解密API key失败:", error);
          res.status(500).json({ error: "解密API key失败" });
          return;
        }
        modelName = userModel.modelName;
      }
    }

    // 7. 调用远程 API
    const response = await fetch(apiUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        messages,
        stream: true,
        model: modelName,
      }),
    });

    if (!response.ok) {
      console.error("API请求失败:", {
        status: response.status,
        statusText: response.statusText,
        url: apiUrl,
        model: modelName,
      });
      res.status(response.status).json({ error: `请求失败: ${response.statusText}` });
      return;
    }

    // 8. SSE 头部
    res.setHeader("Content-Type", "text/event-stream");
    res.setHeader("Cache-Control", "no-cache, no-transform");
    res.setHeader("Connection", "keep-alive");
    res.setHeader("X-Accel-Buffering", "no");

    const reader = response.body?.getReader();
    if (!reader) {
      throw new Error("无法读取远程响应流");
    }

    const decoder = new TextDecoder("utf-8");
    let buffer = "";
    let totalTokens = 0;
    let promptTokens = 0;
    let completionTokens = 0;

    // 9. 流式传输数据
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });

      const lines = buffer.split("\n");
      buffer = lines.pop() || "";

      for (const line of lines) {
        if (!line.trim().startsWith("data:")) continue;
        const jsonDataString = line.slice(5).trim();
        try {
          const jsonData = JSON.parse(jsonDataString);

          // 检查是否有usage信息
          if (jsonData.usage) {
            totalTokens = jsonData.usage.total_tokens || 0;
            promptTokens = jsonData.usage.prompt_tokens || 0;
            completionTokens = jsonData.usage.completion_tokens || 0;
            console.log("Token消耗统计:", {
              total_tokens: totalTokens,
              prompt_tokens: promptTokens,
              completion_tokens: completionTokens,
              model: modelName,
            });
          }

          if (jsonData.choices && jsonData.choices.length > 0) {
            chunkCount++;
            res.write(`data: ${JSON.stringify(jsonData)}\n\n`);

            // 🔧 使用类型断言调用 flush
            const resWithFlush = res as any;
            if (typeof resWithFlush.flush === "function") {
              resWithFlush.flush();
            }
          }
        } catch (error) {
          buffer = jsonDataString; // 等待下一轮补全
        }
      }
    }

    console.log("流式输出结束，最终Token消耗:", totalTokens);

    // 10. 更新模型的token使用量
    if (totalTokens > 0 && user) {
      try {
        const userModel = await em.findOne(Model, {
          modelName: model,
          user: user,
          activate: true,
          isDeleted: false,
        });

        if (userModel) {
          // 更新模型总量
          userModel.tokenUsage += totalTokens;
          userModel.invokeTimes += 1;

          // 记录每日使用量
          const today = new Date();
          today.setHours(0, 0, 0, 0); // 设置为当天0点

          let usageLog = await em.findOne(ModelUsageLog, {
            model: userModel,
            date: today,
          });

          if (usageLog) {
            // 更新当天记录
            usageLog.tokenUsage += totalTokens;
            usageLog.invokeTimes += 1;
          } else {
            // 创建新的当天记录
            usageLog = new ModelUsageLog({
              model: userModel,
              date: today,
              tokenUsage: totalTokens,
              invokeTimes: 1,
            });
            em.persist(usageLog);
          }

          await em.flush();
          console.log("已更新模型使用量:", userModel.modelName, "总量:", userModel.tokenUsage, "调用次数:", userModel.invokeTimes);
        }
      } catch (error) {
        console.error("更新token使用量失败:", error);
      }
    }

    // 11. 操作日志 - 成功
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

    // 12. 操作日志 - 失败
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

    // 如果响应还没有发送，返回错误
    if (!res.headersSent) {
      res.status(500).json({ error: error.message || "流式请求失败" });
    } else {
      res.end();
    }
  }
}
