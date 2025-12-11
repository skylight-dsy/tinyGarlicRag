import jwt from "jsonwebtoken";
import { parseCookies,setCookie } from "nookies";
import { Model } from "src/server/db/entities/model";
import { ModelUsageLog } from "src/server/db/entities/modelUsageLog";
import { User } from "src/server/db/entities/user";
import { EXPIRE_TIME,JWT_SECRET } from "src/server/trpc/middleware/verifyToken";
import { decryptApiKey } from "src/utils/encryption";
import { forkEntityManager } from "src/utils/getOrm";
import redis from "src/utils/redis/redis";

export const config = {
  api: {
    bodyParser: false, // 关闭 Next.js 默认的 bodyParser
  },
};

const r1 = process.env.R1_MODEL || "deepseek-r1";
const v3 = process.env.V3_MODEL || "deepseek-v3";

export default async function handler(req, res) {
  if (req.method !== "POST") {
    res.status(405).json({ error: "Method Not Allowed" });
    return;
  }

  // 手动读取大body
  let rawBody = "";
  try {
    await new Promise((resolve, reject) => {
      req.on("data", (chunk) => {
        rawBody += chunk;
        // 可选：防止恶意大包
        if (rawBody.length > 1024 * 1024 * 200) { // 200MB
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

  let body;
  try {
    body = JSON.parse(rawBody);
  } catch (e) {
    res.status(400).json({ error: "Invalid JSON" });
    return;
  }

  // === 用 nookies 解析 token ===
  const cookies = parseCookies({ req });
  const token = cookies.token;

  if (!token) {
    return res.status(401).json({ error: "未提供身份验证 Token" });
  }

  // === 这里用 body.xxx 取参数 ===
  const { conversation_id, messages, model, uploadedFiles, uploadResult } = body;

  try {
    // 默认配置
    let apiUrl = process.env.NEXTCHAT_URL || "";
    let apiKey = process.env.API_KEY || "";
    let modelName = model;

    // 验证token并获取用户信息（参考verifyToken.ts）
    const decoded = jwt.verify(token, JWT_SECRET) as { id: string, exp: number };

    // 从 Redis 中获取存储的令牌
    const storedSession = await redis.get(`session:${decoded.id}`);
    if (!storedSession) {
      return res.status(401).json({ error: "Token not found or expired" });
    }

    const { token: storedToken } = JSON.parse(storedSession);
    // 检查 token 是否匹配
    if (storedToken !== token) {
      return res.status(401).json({ error: "Invalid token" });
    }

    const em = await forkEntityManager();
    const user = await em.findOne(User, { id: Number(decoded.id) });

    if (user) {
      // 查找用户创建的模型
      const userModel = await em.findOne(Model, {
        modelName: model,
        user: user,
        activate: true,
        isDeleted: false,
      });
      console.log("111");
      console.log(userModel);

      if (userModel) {
        // 使用用户模型的配置
        apiUrl = userModel.apiUrl;
        try {
          apiKey = decryptApiKey(userModel.apiKey);
        } catch (error) {
          console.error("解密API key失败:", error);
          return res.status(500).json({ error: "解密API key失败" });
        }
        modelName = userModel.modelName;
      }
    }

    const response = await fetch(apiUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${apiKey}`,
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

    // SSE头部
    res.setHeader("Content-Type", "text/event-stream");
    res.setHeader("Cache-Control", "no-cache, no-transform");
    res.setHeader("Connection", "keep-alive");
    res.setHeader("X-Accel-Buffering", "no");

    const reader = response.body?.getReader();
    if (!reader) return;

    const decoder = new TextDecoder("utf-8");
    let buffer = "";
    let totalTokens = 0;
    let promptTokens = 0;
    let completionTokens = 0;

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
            res.write(`data: ${JSON.stringify(jsonData)}\n\n`);
            res.flush?.();
          }
        } catch (error) {
          buffer = jsonDataString; // 等待下一轮补全
        }
      }
    }

    console.log("流式输出结束，最终Token消耗:", totalTokens);

    // 更新模型的token使用量
    if (totalTokens > 0 && user) {
      try {
        const em = await forkEntityManager();
        const userEntity = await em.findOne(User, { id: Number(decoded.id) });
        if (userEntity) {
          const userModel = await em.findOne(Model, {
            modelName: model,
            user: userEntity,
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
        }
      } catch (error) {
        console.error("更新token使用量失败:", error);
      }
    }

    res.end();
  } catch (error) {
    const errMsg = error instanceof Error ? error.message : String(error) || "Unknown error";
    res.status(500).json({ error: errMsg });
  }
}
