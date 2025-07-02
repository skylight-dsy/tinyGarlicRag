import FormData from "form-data";
import formidable from "formidable";
import fs from "fs";
import jwt from "jsonwebtoken";
import type { NextApiRequest, NextApiResponse } from "next";
import fetch from "node-fetch";
import { parseCookies, setCookie } from "nookies";
import { OperationLog } from "src/server/db/entities/operationLog";
import { User } from "src/server/db/entities/user";
import { EXPIRE_TIME } from "src/server/trpc/middleware/verifyToken";
import { forkEntityManager } from "src/utils/getOrm";
import redis from "src/utils/redis/redis";

export const config = {
  api: {
    bodyParser: false,
  },
};

const REMOTE_UPLOAD_URL = process.env.REMOTE_URL
  ? process.env.REMOTE_URL + "/v1/api/document/upload"
  : undefined;

// 解析 form-data
function parseForm(req: NextApiRequest): Promise<{ fields: formidable.Fields; files: formidable.Files }> {
  return new Promise((resolve, reject) => {
    try {
      const form = formidable({ multiples: true, keepExtensions: true });
      form.parse(req, (err, fields, files) => {
        if (err) reject(err instanceof Error ? err : new Error(String(err)));
        else resolve({ fields, files });
      });
    } catch (e: any) {
      reject(e.message ? new Error(e.message) : new Error(String(e)));
    }
  });
}

// 过滤敏感字段
function filterFields(fields: formidable.Fields) {
  const filtered: Record<string, any> = {};
  for (const key in fields) {
    if (["password", "token"].includes(key)) continue;
    filtered[key] = fields[key];
  }
  return filtered;
}

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  const start = Date.now();
  const em = await forkEntityManager();
  const ip = req.headers["x-forwarded-for"] || req.socket.remoteAddress;

  if (!REMOTE_UPLOAD_URL) {
    res.status(500).json({ error: "远程上传地址未配置" });
    return;
  }

  if (req.method !== "POST") {
    res.status(405).json({ error: "Method Not Allowed" });
    return;
  }

  // 1. Token 鉴权
  const cookies = parseCookies({ req });
  const token = cookies.token;

  let user: User | null = null;
  let userId: number | undefined;
  let files: formidable.Files = {};

  try {
    if (!token) throw { status: 401, message: "未提供身份验证 Token" };

    const decoded = jwt.verify(
      token,
      process.env.JWT_SECRET || "",
    ) as { id: number; exp: number };

    userId = decoded.id;

    // Redis 校验 session
    await redis.expire(`session:${userId}`, EXPIRE_TIME);

    // 取用户对象
    user = await em.findOne(User, { id: userId });

    // 刷新 token
    setCookie({ res }, "token", token, {
      maxAge: EXPIRE_TIME,
      path: "/",
    });

    // 2. 解析 form-data
    const { fields, files: parsedFiles } = await parseForm(req);
    files = parsedFiles;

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
    for (const key in files) {
      const fileArr = Array.isArray(files[key]) ? files[key] : [files[key]];
      for (const file of fileArr) {
        if (file?.filepath) {
          formData.append(key, fs.createReadStream(file.filepath), {
            filename: file.originalFilename || file.newFilename || "file",
            contentType: file.mimetype ?? "application/octet-stream",
          });
        }
      }
    }

    // 4. 代理上传（带超时控制）
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 60_000);
    let response;
    try {
      response = await fetch(REMOTE_UPLOAD_URL, {
        method: "POST",
        headers: formData.getHeaders(),
        body: formData as any,
        signal: controller.signal,
      });
    } finally {
      clearTimeout(timeout);
    }

    // 5. 转发响应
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
      path: "智能体上传文件",
      type: "mutation",
      input: JSON.stringify({
        fields: filterFields(fields),
        files: Object.keys(files),
      }),
      output: "成功",
      durationMs,
      status: "OK",
      ip: ip ? ip.toString() : "unknown",
      operator: user,
      timestamp: new Date(),
    });
    await em.persistAndFlush(operationLog);

  } catch (error: any) {
    // 记录失败日志
    const durationMs = Date.now() - start;
    const status = error.status || (
      error.name === "TokenExpiredError" || error.name === "JsonWebTokenError"
        ? 401
        : error.message?.includes("formidable")
          ? 400
          : error.message?.includes("aborted")
            ? 504
            : 500
    );
    const operationLog = new OperationLog({
      path: "智能体上传文件",
      type: "mutation",
      input: "[upload]",
      output: error.message || String(error),
      durationMs,
      status: "NOT-OK",
      ip: ip ? ip.toString() : "unknown",
      operator: user,
      timestamp: new Date(),
    });
    try {
      await em.persistAndFlush(operationLog);
    } catch { res.status(status).json({ error: error.message || "服务异常" }); }
  }
}
