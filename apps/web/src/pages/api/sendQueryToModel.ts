import jwt from "jsonwebtoken";
import { parseCookies,setCookie } from "nookies";
import { EXPIRE_TIME } from "src/server/trpc/middleware/verifyToken";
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
    const response = await fetch(process.env.NEXTCHAT_URL || "", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${process.env.API_KEY}`,
      },
      body: JSON.stringify({
        conversation_id,
        messages,
        stream: true,
        model,
        temperature: 0.5,
      }),
    });

    if (!response.ok) {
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
          if (jsonData.choices && jsonData.choices.length > 0) {
            res.write(`data: ${JSON.stringify(jsonData)}\n\n`);
            res.flush?.();
          }
        } catch (error) {
          buffer = jsonDataString; // 等待下一轮补全
        }
      }
    }

    res.end();
  } catch (error) {
    const errMsg = error instanceof Error ? error.message : String(error) || "Unknown error";
    res.status(500).json({ error: errMsg });
  }
}
