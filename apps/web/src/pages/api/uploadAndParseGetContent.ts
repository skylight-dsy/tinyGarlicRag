// pages/api/upload-and-parse.ts

import FormData from "form-data";
import formidable from "formidable";
import fs from "fs";
import type { NextApiRequest, NextApiResponse } from "next";
import fetch from "node-fetch";
import path from "path";
import { OperationLog } from "src/server/db/entities/operationLog";
import { requireAuth } from "src/utils/auth/verifyTokenApi";
import { forkEntityManager } from "src/utils/getOrm";

export const config = {
  api: {
    bodyParser: false,
  },
};

const BACKEND_URL = process.env.REMOTE_URL + "/v1/document/upload_and_parse_get_content";

// 本地保存目录
const UPLOAD_DIR = path.resolve(process.cwd(), "uploads");

function parseForm(req: NextApiRequest): Promise<{ fields: formidable.Fields; files: formidable.Files }> {
  return new Promise((resolve, reject) => {
    const form = formidable({ multiples: true, keepExtensions: true });
    form.parse(req, (err, fields, files) => {
      if (err) reject(err instanceof Error ? err : new Error(String(err)));
      else resolve({ fields, files });
    });
  });
}

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  const start = Date.now();
  const em = await forkEntityManager();
  const ip = req.headers["x-forwarded-for"] || req.socket.remoteAddress;

  if (req.method !== "POST") {
    res.status(405).json({ error: "Method Not Allowed" });
    return;
  }

  // 1. Token 验证（使用公共函数）
  const auth = await requireAuth(req, res);
  if (!auth) return;

  const { user, userId } = auth;

  try {
    // 2. 解析 form-data
    const { fields, files } = await parseForm(req);

    // 3. 构造 form-data
    const formData = new FormData();

    for (const key in fields) {
      const val = fields[key];
      if (Array.isArray(val)) {
        val.forEach((v) => formData.append(key, v));
      } else if (val !== undefined) {
        formData.append(key, val as string);
      }
    }

    // 确保本地uploads目录存在
    if (!fs.existsSync(UPLOAD_DIR)) {
      fs.mkdirSync(UPLOAD_DIR, { recursive: true });
      console.log("创建uploads目录: ", UPLOAD_DIR);
    } else {
      console.log("uploads目录已存在: ", UPLOAD_DIR);
    }

    for (const key in files) {
      const file = files[key];
      if (Array.isArray(file)) {
        file.forEach((f, idx) => {
          const filepath = (f as any).filepath;
          const filename = (f as any).originalFilename || (f as any).newFilename || "file";
          const targetPath = path.join(UPLOAD_DIR, filename);

          if (!fs.existsSync(filepath)) {
            console.error(`[${key}][${idx}] 临时文件不存在: ${filepath}`);
          } else {
            fs.copyFileSync(filepath, targetPath);
            console.log(`[${key}][${idx}] 已拷贝到: ${targetPath}`);
          }

          formData.append(key, fs.createReadStream(filepath), {
            filename,
            contentType: (f as any).mimetype,
          });
        });
      } else if (file) {
        const filepath = (file as any).filepath;
        const filename = (file as any).originalFilename || (file as any).newFilename || "file";
        const targetPath = path.join(UPLOAD_DIR, filename);

        if (!fs.existsSync(filepath)) {
          console.error(`[${key}] 临时文件不存在: ${filepath}`);
        } else {
          fs.copyFileSync(filepath, targetPath);
          console.log(`[${key}] 已拷贝到: ${targetPath}`);
        }

        formData.append(key, fs.createReadStream(filepath), {
          filename,
          contentType: (file as any).mimetype,
        });
      }
    }

    // 4. 代理转发
    const response = await fetch(BACKEND_URL, {
      method: "POST",
      headers: formData.getHeaders(),
      body: formData as any,
    });

    // 5. 读取并转发响应
    const contentType = response.headers.get("content-type") || "";
    let output: any;
    if (contentType.includes("application/json")) {
      output = await response.json();
      res.status(response.status).json(output);
    } else {
      const arrayBuffer = await response.arrayBuffer();
      output = "[binary response]";
      const buffer = Buffer.from(arrayBuffer);
      res.status(response.status);
      res.setHeader("Content-Type", contentType);
      res.end(buffer);
    }

    // 6. 记录操作日志（成功）
    const durationMs = Date.now() - start;
    const operationLog = new OperationLog({
      path: "智能体解析文件",
      type: "mutation",
      input: "文件",
      output: "成功",
      durationMs,
      status: "OK",
      ip: ip ? ip.toString() : "unknown",
      operator: user,
      timestamp: new Date(),
    });
    await em.persistAndFlush(operationLog);

  } catch (error: any) {
    console.error("上传处理异常：", error);
    // 记录失败日志
    const durationMs = Date.now() - start;
    const operationLog = new OperationLog({
      path: "智能体解析文件",
      type: "mutation",
      input: "[upload_and_parse]",
      output: error.message,
      durationMs,
      status: "NOT-OK",
      ip: ip ? ip.toString() : "unknown",
      operator: user,
      timestamp: new Date(),
    });

    try {
      await em.persistAndFlush(operationLog);
    } catch (logError) {
      console.error("日志记录失败：", logError);
    }

    res.status(500).json({ error: error.message || "文件解析失败" });
  }
}
