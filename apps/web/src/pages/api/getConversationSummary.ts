import jwt from "jsonwebtoken";
import redis from "src/utils/redis/redis";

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


  const { question, conversation } = req.body; // 前端传来的提问和对话

  if (!question || !conversation) {
    res.status(400).json({ error: "缺少必要参数: question 或 conversation" });
    return;
  }

  try {
    // **🔹 解析 JWT**
    const decoded = jwt.verify(token, process.env.JWT_SECRET || "") as { id: number; sessionId: string; exp: number };

    if (!decoded.sessionId) {
      return res.status(401).json({ error: "无效的 Token: sessionId 缺失" });
    }

    // **🔹 从 Redis 获取会话信息**
    const sessionKey = `sessions:${decoded.id}`;
    const activeSessions = await redis.lrange(sessionKey, 0, -1);

    if (!activeSessions.includes(decoded.sessionId)) {
      return res.status(401).json({ error: "Session 已过期或无效" });
    }

    const prompt = `
      你是一个智能助手，请根据以下对话生成一个简洁的标题：
      - 用户提问: ${question}
      - 机器人回复: ${conversation}

      请用20个字符以内的中文，提炼出一个精准的标题。
      直接返回标题，不要添加其他内容。
    `;

    const response = await fetch(process.env.NEXTCHAT_URL || "", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${process.env.API_KEY}`,
      },
      body: JSON.stringify({
        model: "deepseek-v3", // 或者你用的 AI 模型
        messages: [{ role: "user", content: prompt }],
        temperature: 0.5,
        stream: false,
        conversation_id:"1X",
      }),
    });

    if (!response.ok) {
      res.status(response.status).json({ error: `请求失败: ${response.statusText}` });
      return;
    }

    const data = await response.json();
    const generatedTitle = data.choices?.[0]?.message?.content?.trim() || "未命名对话";

    res.status(200).json({
      title: generatedTitle,
      question,
      conversation,
    });
  } catch (error: any) {
    res.status(500).json({ error: error.message || "未知错误" });
  }
}
