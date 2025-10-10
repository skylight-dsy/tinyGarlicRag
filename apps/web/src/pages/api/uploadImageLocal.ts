import formidable from "formidable";
import fs from "fs/promises";
import jwt from "jsonwebtoken";
import type { NextApiRequest, NextApiResponse } from "next";
import { parseCookies,setCookie } from "nookies";
import path from "path";
import { OperationLog } from "src/server/db/entities/operationLog";
import { User } from "src/server/db/entities/user";
import { EXPIRE_TIME } from "src/server/trpc/middleware/verifyToken";
import { downloadUrl } from "src/utils/fetchUrls";
import { forkEntityManager } from "src/utils/getOrm";
import redis from "src/utils/redis/redis";

export const config = {
  api: {
    bodyParser: false,
  },
};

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

  let user: User | null = null;
  let userId: number | undefined;

  try {
    // 1. Token 验证 (nookies)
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

    // 2. 解析 form-data
    const { fields, files } = await parseForm(req);

    // 3. 确保本地uploads目录存在（异步）
    try {
      await fs.mkdir(UPLOAD_DIR, { recursive: true });
      console.log("已确保uploads目录存在: ", UPLOAD_DIR);
    } catch (e) {
      console.error("创建uploads目录失败: ", e);
      throw new Error("服务器文件系统异常");
    }

    // 4. 保存文件到本地并生成URL（异步）
    const result: { fileName: string; url: string; }[] = [];

    const saveFile = async (f: any, key: string, idx?: number) => {
      const filepath = f.filepath;
      const filename = f.originalFilename || f.newFilename || "file";
      const safeFileName = `${Date.now()}_${Math.random().toString(36).slice(2, 8)}_${filename}`;
      const targetPath = path.join(UPLOAD_DIR, safeFileName);

      try {
        // 检查临时文件是否存在
        await fs.access(filepath);

        // 异步拷贝
        await fs.copyFile(filepath, targetPath);
        console.log(`[${key}]${typeof idx === "number" ? `[${idx}]` : ""} 已拷贝到: ${targetPath}`);
        result.push({
          fileName: safeFileName,
          url: `${downloadUrl}?file=${encodeURIComponent(safeFileName)}`,
        });
      } catch (err) {
        console.error(`[${key}]${typeof idx === "number" ? `[${idx}]` : ""} 文件处理失败: ${filepath}`, err);
      }
    };

    // 遍历 files，全部异步保存
    const promises: Promise<void>[] = [];
    for (const key in files) {
      const file = files[key];
      if (Array.isArray(file)) {
        file.forEach((f, idx) => {
          promises.push(saveFile(f, key, idx));
        });
      } else if (file) {
        promises.push(saveFile(file, key));
      }
    }
    await Promise.all(promises);

    // 5. 返回本地URL
    res.status(200).json({
      code: 0,
      message: "上传成功",
      files: result, // [{fileName, url}]
    });

    // 6. 记录操作日志（成功）
    const durationMs = Date.now() - start;
    const operationLog = new OperationLog({
      path: "本地图片上传",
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
      path: "本地图片上传",
      type: "mutation",
      input: "[upload]",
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
