import jwt from "jsonwebtoken";
import { setCookie } from "nookies";
import { EXPIRE_TIME } from "src/server/trpc/middleware/verifyToken";
import redis from "src/utils/redis/redis";

const r1 = process.env.R1_MODEL || "deepseek-r1";
const v3 = process.env.V3_MODEL || "deepseek-v3";

export default async function handler(req, res) {
  if (req.method !== "POST") {
    res.status(405).json({ error: "Method Not Allowed" });
    return;
  }

  const cookieHeader = req.headers.cookie || "";
  const cookies = Object.fromEntries(
    cookieHeader.split("; ").map((c) => {
      const [key, ...value] = c.split("=");
      return [key, value.join("=")];
    }),
  );

  const token = cookies.token;

  if (!token) {
    return res.status(401).json({ error: "未提供身份验证 Token" });
  }

  const { conversation_id, messages, model,uploadedFiles,uploadResult } = req.body;

  try {

    // const decoded = jwt.verify(
    //   token,
    //   process.env.JWT_SECRET || "",
    // ) as { id: number; sessionId: string; exp: number };

    // if (!decoded.sessionId) {
    //   return res.status(401).json({ error: "无效的 Token: sessionId 缺失" });
    // }

    // // **🔹 从 Redis 获取会话信息**
    // const sessionKey = `sessions:${decoded.id}`;
    // const activeSessions = await redis.lrange(sessionKey, 0, -1);

    // if (!activeSessions.includes(decoded.sessionId)) {
    //   return res.status(401).json({ error: "Session 已过期或无效" });
    // }

    // await redis.expire(`session:${decoded.id}`, EXPIRE_TIME);

    // setCookie({ res }, "token", token, {
    //   maxAge: EXPIRE_TIME,
    //   path: "/",
    // });

    const response = await fetch(process.env.NEXTCHAT_URL || "", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${process.env.API_KEY}`,
      },
      body: JSON.stringify({
        conversation_id, // 确保 conversation_id 传递给 DeepSeek API
        messages: messages,
        stream: true,
        model: model === "deepseek-r1" ? r1 : v3,
        temperature: 0.5,
      }),
    });

    if (!response.ok) {
      res.status(response.status).json({ error: `请求失败: ${response.statusText}` });
      return;
    }

    // 服务器发送事件 (SSE) 头部，确保前端流式接收数据
    res.setHeader("Content-Type", "text/event-stream");
    res.setHeader("Cache-Control", "no-cache, no-transform");
    res.setHeader("Connection", "keep-alive");
    res.setHeader("X-Accel-Buffering", "no"); // 关闭 Nginx 缓冲

    const reader = response.body?.getReader();
    if (!reader) return;

    const decoder = new TextDecoder("utf-8");
    let buffer = ""; //  存储 JSON 片段，防止丢失数据

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });

      const lines = buffer.split("\n"); //  按行拆分数据
      buffer = lines.pop() || ""; //  保留不完整的 JSON 片段，等待下一个 chunk 拼接

      for (const line of lines) {
        if (!line.trim().startsWith("data:")) continue; // 过滤无效数据

        const jsonDataString = line.slice(5).trim(); // 移除 "data: "

        try {
          const jsonData = JSON.parse(jsonDataString);

          if (jsonData.choices && jsonData.choices.length > 0) {
            res.write(`data: ${JSON.stringify(jsonData)}\n\n`);
            res.flush?.(); // 仅在支持 flush 时调用
          }
        } catch (error) {
          buffer = jsonDataString; // ❗将不完整的 JSON 片段存储，等待完整数据
        }
      }
    }

    res.end();
  } catch (error) {
    res.status(500).json({ error: error || "Unknown error" });
  }
}
