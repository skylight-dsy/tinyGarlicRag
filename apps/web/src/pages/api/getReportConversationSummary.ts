// pages/api/generate-report-title.ts

import type { NextApiRequest, NextApiResponse } from "next";
import { OperationLog } from "src/server/db/entities/operationLog";
import { requireAuth } from "src/utils/auth/verifyTokenApi";
import { forkEntityManager } from "src/utils/getOrm";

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
    const { question, conversation } = req.body;

    if (!question || !conversation) {
      res.status(400).json({ error: "缺少必要参数: question 或 conversation" });
      return;
    }

    // 🔧 参数类型检查
    if (typeof question !== "string" || typeof conversation !== "string") {
      res.status(400).json({ error: "参数类型错误: question 和 conversation 必须是字符串" });
      return;
    }

    console.log(`[generate-report-title] 用户${userId} 生成报告标题, 提问: ${question.substring(0, 50)}`);

    // 4. 构建提示词
    const prompt = `
      你是一个智能助手，请根据以下对话生成一个简洁的标题：
      - 用户想生成一份学术报告，用户发送的消息是${question}

      请用20个字符以内的中文，提炼出一个精准的标题。
      直接返回标题，不要添加其他内容。
    `;

    // 5. 调用 AI 模型生成标题
    const response = await fetch(process.env.NEXTCHAT_URL || "", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${process.env.API_KEY}`,
      },
      body: JSON.stringify({
        model: process.env.NEXT_PUBLIC_DEEPSEEKV3,
        messages: [{ role: "user", content: prompt }],
        temperature: 0.5,
        stream: false,
        conversation_id: "1X",
      }),
    });

    if (!response.ok) {
      throw new Error(`AI 请求失败: ${response.statusText}`);
    }

    const data = await response.json();
    const generatedTitle = data.choices?.[0]?.message?.content?.trim() || "未命名报告";

    // 6. 操作日志 - 成功
    const durationMs = Date.now() - start;
    const operationLog = new OperationLog({
      path: "生成学术报告标题",
      type: "create",
      input: `question: ${question.substring(0, 100)}`,
      output: generatedTitle,
      durationMs,
      status: "OK",
      ip: ip || "unknown",
      operator: user,
      timestamp: new Date(),
    });
    await em.persistAndFlush(operationLog);

    res.status(200).json({
      title: generatedTitle,
      question,
      conversation,
    });

  } catch (error: any) {
    console.error("生成报告标题处理异常：", error);

    // 7. 操作日志 - 失败
    const durationMs = Date.now() - start;
    const operationLog = new OperationLog({
      path: "生成学术报告标题",
      type: "create",
      input: req.body?.question ? `question: ${req.body.question.substring(0, 100)}` : "[unknown]",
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

    res.status(500).json({ error: error.message || "生成报告标题失败" });
  }
}
