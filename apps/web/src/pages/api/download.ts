import fs from "fs";
import jwt from "jsonwebtoken";
import type { NextApiRequest, NextApiResponse } from "next";
import { parseCookies,setCookie } from "nookies";
import path from "path";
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

const UPLOAD_DIR = path.resolve(process.cwd(), "uploads");

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  const start = Date.now();
  const em = await forkEntityManager();
  const ip = req.headers["x-forwarded-for"] || req.socket.remoteAddress;

  let user: User | null = null;
  let userId: number | undefined;

  try {
    // 1. Token 验证（使用 nookies）
    const cookies = parseCookies({ req });
    const token = cookies.token;

    if (!token) throw new Error("未提供身份验证 Token");

    const decoded = jwt.verify(
      token,
      process.env.JWT_SECRET || "",
    ) as { id: number; exp: number };

    userId = decoded.id;
    await redis.expire(`session:${userId}`, EXPIRE_TIME);
    user = await em.findOne(User, { id: userId });
    setCookie({ res }, "token", token, {
      maxAge: EXPIRE_TIME,
      path: "/",
    });

    // 2. 检查 GET
    if (req.method !== "GET") {
      res.status(405).json({ error: "Method Not Allowed" });
      return;
    }

    // 3. 获取文件名
    const { file } = req.query;
    if (!file || Array.isArray(file)) {
      res.status(400).send("No file specified");
      return;
    }
    const filename = file;

    // 4. 防止目录穿越攻击
    if (filename.includes("..") || filename.includes("/")) {
      res.status(400).send("Invalid file name");
      return;
    }

    const filePath = path.resolve(UPLOAD_DIR, filename);

    // 5. 检查文件存在
    if (!fs.existsSync(filePath)) {
      res.status(404).send("File not found");
      return;
    }

    // 6. 记录日志
    console.log(`[download] 用户${userId} 下载文件: ${filename} 路径: ${filePath}`);

    // 7. 设置 headers 并返回文件
    const stat = fs.statSync(filePath);
    res.setHeader("Content-Length", stat.size);
    res.setHeader("Content-Disposition", `inline; filename*=UTF-8''${encodeURIComponent(filename)}`);
    res.setHeader("Content-Type", "application/octet-stream");

    const stream = fs.createReadStream(filePath);
    stream.pipe(res);

    // 8. 操作日志
    const durationMs = Date.now() - start;
    const operationLog = new OperationLog({
      path: "文件下载",
      type: "query",
      input: filename,
      output: "成功",
      durationMs,
      status: "OK",
      ip: ip ? ip.toString() : "unknown",
      operator: user,
      timestamp: new Date(),
    });
    await em.persistAndFlush(operationLog);

  } catch (error: any) {
    console.error("下载处理异常：", error);
    // 记录失败日志
    const durationMs = Date.now() - start;
    const operationLog = new OperationLog({
      path: "文件下载",
      type: "query",
      input: "[download]",
      output: error.message,
      durationMs,
      status: "NOT-OK",
      ip: ip ? ip.toString() : "unknown",
      operator: user,
      timestamp: new Date(),
    });
    await em.persistAndFlush(operationLog);
    res.status(401).json({ error: error.message || "鉴权失败" });
  }
}
