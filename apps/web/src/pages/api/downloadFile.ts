// pages/api/download-doc.ts

import type { NextApiRequest, NextApiResponse } from "next";
import fetch from "node-fetch";
import { OperationLog } from "src/server/db/entities/operationLog";
import { requireAuth } from "src/utils/auth/verifyTokenApi";
import { forkEntityManager } from "src/utils/getOrm";

const DOWNLOAD_API_URL = process.env.REMOTE_URL + "/v1/document/get";
const API_KEY = "ragflow-NlYWJiYzk2YzY4NDExZWY4NjNhMDA1MD";

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  const start = Date.now();
  const em = await forkEntityManager();
  const ip = (req.headers["x-forwarded-for"] || req.socket.remoteAddress) as string;

  // 1. Token 验证（使用公共函数）
  const auth = await requireAuth(req, res);
  if (!auth) return; // 验证失败，已自动返回错误响应

  const { user, userId } = auth;

  try {
    // 2. 检查 GET
    if (req.method !== "GET") {
      res.status(405).json({ error: "Method Not Allowed" });
      return;
    }

    // 3. 获取文档 ID 和名称
    const { doc_id, doc_name } = req.query;

    // 🔧 类型检查：确保 doc_id 是字符串
    if (!doc_id || typeof doc_id !== "string") {
      res.status(400).json({ error: "文档ID不能为空或格式不正确" });
      return;
    }

    // 🔧 类型检查：确保 doc_name 是字符串或 undefined
    if (doc_name && typeof doc_name !== "string") {
      res.status(400).json({ error: "文档名称格式不正确" });
      return;
    }

    console.log(`[download] 用户${userId} 下载文档: ${doc_id}, 文档名: ${doc_name || "未指定"}`);

    // 4. 从远程 API 下载文档
    const response = await fetch(`${DOWNLOAD_API_URL}/${doc_id}`, {
      method: "GET",
      headers: {
        Authorization: `Bearer ${API_KEY}`,
      },
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`远程下载请求失败: ${errorText}`);
    }

    // 5. 获取内容类型和文件名
    const contentType = response.headers.get("Content-Type") || "application/octet-stream";
    let contentDisposition = response.headers.get("Content-Disposition");

    // 如果 `Content-Disposition` 没有提供文件名，使用 doc_name 作为文件名
    if (!contentDisposition) {
      if (doc_name) {
        contentDisposition = `attachment; filename*=UTF-8''${encodeURIComponent(doc_name)}`;
      } else {
        const extension = contentType.split("/").pop() || "bin";
        contentDisposition = `attachment; filename="${doc_id}.${extension}"`;
      }
    }

    // 6. 读取文件内容并设置响应头
    const buffer = await response.buffer();
    res.setHeader("Content-Type", contentType);
    res.setHeader("Content-Disposition", contentDisposition);
    res.setHeader("Content-Length", buffer.length);
    res.status(200).send(buffer);

    // 7. 操作日志 - 成功
    const durationMs = Date.now() - start;
    const operationLog = new OperationLog({
      path: "文档下载",
      type: "query",
      input: `doc_id: ${doc_id}, doc_name: ${doc_name || "未指定"}`,
      output: "成功",
      durationMs,
      status: "OK",
      ip: ip || "unknown",
      operator: user,
      timestamp: new Date(),
    });
    await em.persistAndFlush(operationLog);

  } catch (error: any) {
    console.error("文档下载处理异常：", error);

    // 8. 操作日志 - 失败
    const durationMs = Date.now() - start;
    // 🔧 安全地获取 doc_id
    const docIdStr = typeof req.query.doc_id === "string" ? req.query.doc_id : "[unknown]";

    const operationLog = new OperationLog({
      path: "文档下载",
      type: "query",
      input: `doc_id: ${docIdStr}`,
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

    res.status(500).json({ error: error.message || "下载失败" });
  }
}
