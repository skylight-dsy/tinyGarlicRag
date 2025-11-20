import * as cookie from "cookie";
import FormData from "form-data";
import formidable from "formidable";
import fs from "fs";
import jwt from "jsonwebtoken";
import type { NextApiRequest, NextApiResponse } from "next";
import fetch from "node-fetch";
import { setCookie } from "nookies";
import { OperationLog } from "src/server/db/entities/operationLog";
import { ReportSectionFileReference } from "src/server/db/entities/reportSectionFileReference";
import { User } from "src/server/db/entities/user";
import { UserConversations } from "src/server/db/entities/userConversations";
import { EXPIRE_TIME } from "src/server/trpc/middleware/verifyToken";
import { forkEntityManager } from "src/utils/getOrm";
import redis from "src/utils/redis/redis";

export const config = {
  api: {
    bodyParser: false,
  },
};

const REMOTE_CREATE_KB_URL = process.env.REMOTE_URL + "/v1/kb/create";
const REMOTE_UPLOAD_URL = process.env.REMOTE_URL + "/v1/api/document/upload";

interface RemoteKnowledgeBaseResponse {
  data?: { kb_id?: string };
  retcode?: number;
  retmsg?: string;
}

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

  let user: User | null = null;
  let userId: number | undefined;

  if (req.method !== "POST") {
    res.status(405).json({ error: "Method Not Allowed" });
    return;
  }

  try {
    // 1. Token 验证
    const cookieHeader = req.headers.cookie || "";
    const cookies = cookie.parse(cookieHeader);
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

    // 3. 从 query 参数中获取报告章节信息
    const conversationId = parseInt(fields.conversationId?.[0] || "0", 10);
    const outlineIndex = parseInt(fields.outlineIndex?.[0] || "0", 10);
    const sectionIndex = parseInt(fields.sectionIndex?.[0] || "0", 10);

    if (!conversationId || outlineIndex === undefined || sectionIndex === undefined) {
      throw new Error("缺少必要的报告章节信息参数");
    }

    // 4. 创建智能体（远程）
    const createKbResp = await fetch(REMOTE_CREATE_KB_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: "新智能体" }),
    });
    if (!createKbResp.ok) {
      throw new Error("远程智能体创建失败");
    }
    const kbData = (await createKbResp.json()) as RemoteKnowledgeBaseResponse;
    const kb_id = kbData?.data?.kb_id;
    if (!kb_id) {
      throw new Error("远程智能体返回数据异常");
    }

    // 5. 上传每个文件到远程智能体，并立即删除本地临时文件
    const uploadResults: any[] = [];
    const uploadedFileNames: string[] = [];

    for (const key in files) {
      const fileField = files[key];
      const fileArr = Array.isArray(fileField) ? fileField : [fileField];
      for (const file of fileArr) {
        const filepath = (file as any).filepath;
        const filename = (file as any).originalFilename || (file as any).newFilename || "file";
        const formData = new FormData();
        formData.append("kb_id", kb_id);
        formData.append("file", fs.createReadStream(filepath), {
          filename,
          contentType: (file as any).mimetype,
        });

        const uploadResp = await fetch(REMOTE_UPLOAD_URL, {
          method: "POST",
          headers: formData.getHeaders(),
          body: formData as any,
        });

        const uploadResult = await uploadResp.json().catch(() => ({}));
        uploadResults.push({
          field: key,
          filename,
          status: uploadResp.status,
          data: uploadResult,
        });

        // 记录成功上传的文件名
        if (uploadResp.status === 200 || uploadResp.status === 201) {
          uploadedFileNames.push(filename);
        }

        // 删除临时文件
        try {
          fs.unlinkSync(filepath);
        } catch (e) {
          console.warn(`删除临时文件失败: ${filepath}`, e);
        }
      }
    }

    // 6. 保存上传的文件名到报告章节文件引用表
    if (uploadedFileNames.length > 0) {
      try {
        // ✅ 使用类引用而不是字符串
        const existingReference = await em.findOne(ReportSectionFileReference, {
          conversation: { id: conversationId },
          outlineIndex,
          sectionIndex,
        });

        const fileNamesWithImgurl = uploadedFileNames.map((fileName) => ({
          fileName,
          imgurl: undefined,
        }));

        if (existingReference) {
          // 如果存在，合并文件列表（避免重复）
          const existingFileNames = new Set(
            existingReference.fileNames.map((f) => f.fileName),
          );
          const newFileNames = fileNamesWithImgurl.filter(
            (f) => !existingFileNames.has(f.fileName),
          );
          existingReference.fileNames = [
            ...existingReference.fileNames,
            ...newFileNames,
          ];
          await em.persistAndFlush(existingReference);
        } else {
          // 如果不存在，创建新记录
          // ✅ 使用类引用而不是字符串
          const conversationExists = await em.findOne(UserConversations, {
            id: conversationId,
          });

          if (!conversationExists) {
            throw new Error("对话记录不存在");
          }

          // ✅ 使用类引用而不是字符串
          const conversation = em.getReference(UserConversations, conversationId);

          const newReference = new ReportSectionFileReference({
            conversation,
            outlineIndex,
            sectionIndex,
            sectionTitle: `第 ${outlineIndex}.${sectionIndex} 章节`,
            fileNames: fileNamesWithImgurl,
          });
          await em.persistAndFlush(newReference);
        }
      } catch (dbError: any) {
        console.error("保存文件引用到数据库失败:", dbError);
        // 不中断主流程，仅记录错误
      }
    }

    // 7. 返回结果
    res.status(200).json({
      kb_id,
      uploadResults,
      uploadedFileNames,
    });

    // 8. 操作日志（成功）
    const durationMs = Date.now() - start;
    const operationLog = new OperationLog({
      path: "智慧报告文件&上传",
      type: "mutation",
      input: `conversationId: ${conversationId},
      outlineIndex: ${outlineIndex}, sectionIndex: ${sectionIndex}, files: ${Object.values(files)
  .map((f: any) =>
    Array.isArray(f)
      ? f.map((ff) => ff.originalFilename).join(",")
      : f.originalFilename,
  )
  .join(",")}`,
      output: `kb_id: ${kb_id}, upload: ${uploadResults
        .map((r) => r.status)
        .join(",")}`,
      durationMs,
      status: "OK",
      ip: ip ? ip.toString() : "unknown",
      operator: user,
      timestamp: new Date(),
    });
    await em.persistAndFlush(operationLog);
  } catch (error: any) {
    // 操作日志（失败）
    const durationMs = Date.now() - start;
    const operationLog = new OperationLog({
      path: "智慧报告文件&上传",
      type: "mutation",
      input: "[formidable-upload]",
      output: error.message,
      durationMs,
      status: "NOT-OK",
      ip: ip ? ip.toString() : "unknown",
      operator: user,
      timestamp: new Date(),
    });
    await em.persistAndFlush(operationLog);

    res.status(500).json({ error: error.message || "服务器错误" });
  }
}
