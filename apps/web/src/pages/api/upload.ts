// pages/api/upload.ts

import FormData from "form-data";
import formidable from "formidable";
import fs from "fs";
import type { NextApiRequest, NextApiResponse } from "next";
import fetch from "node-fetch";
import { KnowledgeBase } from "src/server/db/entities/knowledgeBase";
import { AuditStatus, KnowledgeBaseAudit } from "src/server/db/entities/KnowledgeBaseAudit";
import { OperationLog } from "src/server/db/entities/operationLog";
import { requireAuth } from "src/utils/auth/verifyTokenApi";
import { forkEntityManager } from "src/utils/getOrm";

export const config = {
  api: {
    bodyParser: false,
  },
};

const REMOTE_UPLOAD_URL = process.env.REMOTE_URL
  ? process.env.REMOTE_URL + "/v1/api/document/upload"
  : undefined;

const REMOTE_CHANGE_STATUS_URL = process.env.REMOTE_URL
  ? process.env.REMOTE_URL + "/v1/api/document/change_status"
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

// 获取字段值（处理数组情况）
function getFieldValue(field: string | string[] | undefined): string | undefined {
  if (Array.isArray(field)) {
    return field[0];
  }
  return field;
}

// 禁用文档函数
async function disableDocument(docId: string): Promise<{ docId: string; success: boolean; error?: string }> {
  if (!REMOTE_CHANGE_STATUS_URL) {
    return { docId, success: false, error: "远程状态变更地址未配置" };
  }

  try {
    const response = await fetch(REMOTE_CHANGE_STATUS_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        doc_id: docId,
        status: "0",
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error(`禁用文档 ${docId} 失败:`, errorText);
      return { docId, success: false, error: errorText };
    }

    console.log(`禁用文档 ${docId} 成功`);
    return { docId, success: true };
  } catch (error) {
    const errorMsg = error instanceof Error ? error.message : String(error);
    console.error(`禁用文档 ${docId} 异常:`, errorMsg);
    return { docId, success: false, error: errorMsg };
  }
}

// 批量禁用文档（使用 Promise.allSettled）
async function disableDocuments(docIds: string[]): Promise<{
  disabledDocIds: string[];
  failedDocIds: string[];
  errors: Record<string, string>;
}> {
  if (docIds.length === 0) {
    return { disabledDocIds: [], failedDocIds: [], errors: {} };
  }

  const results = await Promise.allSettled(
    docIds.map((docId) => disableDocument(docId)),
  );

  const disabledDocIds: string[] = [];
  const failedDocIds: string[] = [];
  const errors: Record<string, string> = {};

  results.forEach((result, index) => {
    const docId = docIds[index];

    if (result.status === "fulfilled") {
      if (result.value.success) {
        disabledDocIds.push(docId);
      } else {
        failedDocIds.push(docId);
        if (result.value.error) {
          errors[docId] = result.value.error;
        }
      }
    } else {
      // Promise rejected
      failedDocIds.push(docId);
      errors[docId] = result.reason?.message || "未知错误";
    }
  });

  return { disabledDocIds, failedDocIds, errors };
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

  // 1. Token 验证
  const auth = await requireAuth(req, res);
  if (!auth) return;

  const { user, userId } = auth;

  let files: formidable.Files = {};
  let needAudit = false;
  let auditId: number | undefined;

  try {
    // 2. 解析 form-data
    const { fields, files: parsedFiles } = await parseForm(req);
    files = parsedFiles;

    // 3. 检查是否需要审核（公开且已发布的智能体）
    const kbId = getFieldValue(fields.kb_id);

    if (kbId) {
      const knowledgeBase = await em.findOne(KnowledgeBase, { knowledgeBaseId: kbId });

      if (knowledgeBase) {
        const isPublicAndPublished = knowledgeBase.permission === "public" && knowledgeBase.isPublished;

        if (isPublicAndPublished) {
          // 获取上传的文件名
          const uploadedFileNames: string[] = [];
          for (const key in files) {
            const fileArr = Array.isArray(files[key]) ? files[key] : [files[key]];
            for (const file of fileArr) {
              if (file?.originalFilename) {
                uploadedFileNames.push(file.originalFilename);
              }
            }
          }

          // 创建审核记录
          const newAudit = new KnowledgeBaseAudit({
            knowledgeBaseId: knowledgeBase.id,
            applicantId: userId,
            status: AuditStatus.PENDING,
            remark: `公开智能体上传新文件：${uploadedFileNames.join("、") || "未知文件"}`,
          });

          await em.persistAndFlush(newAudit);

          needAudit = true;
          auditId = newAudit.id;
        }
      }
    }

    // 4. 构造 form-data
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

    // 5. 代理上传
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

    // 6. 处理响应
    const contentType = response.headers.get("content-type") || "";
    if (contentType.includes("application/json")) {
      const output = await response.json();

      // 7. 如果需要审核，批量禁用上传的文档
      let disableResult =
      { disabledDocIds: [] as string[], failedDocIds: [] as string[], errors: {} as Record<string, string> };

      if (needAudit && output.data) {
        // 获取上传成功的文档ID列表
        const uploadedDocs = Array.isArray(output.data) ? output.data : [output.data];
        const docIds = uploadedDocs
          .map((doc: any) => doc?.id || doc?.doc_id)
          .filter((id: any): id is string => !!id);

        // 并行禁用所有文档
        disableResult = await disableDocuments(docIds);

        // 记录禁用结果
        if (disableResult.failedDocIds.length > 0) {
          console.warn(`部分文档禁用失败: ${disableResult.failedDocIds.join(", ")}`);
        }
      }

      // 添加审核信息到响应
      res.status(response.status).json({
        ...output,
        needAudit,
        auditId,
        disabledDocIds: disableResult.disabledDocIds,
        failedDocIds: disableResult.failedDocIds,
        auditMessage: needAudit
          ? disableResult.failedDocIds.length > 0
            ? `文件上传成功，已提交审核申请。${disableResult.disabledDocIds.length}个文档已禁用，${disableResult.failedDocIds.length}个文档禁用失败`
            : "文件上传成功，已提交审核申请，文档已暂时禁用，待审核通过后启用"
          : undefined,
      });
    } else {
      const arrayBuffer = await response.arrayBuffer();
      const buffer = Buffer.from(arrayBuffer);
      res.status(response.status);
      res.setHeader("Content-Type", contentType);
      res.end(buffer);
    }

    // 8. 记录操作日志
    const durationMs = Date.now() - start;
    const operationLog = new OperationLog({
      path: "智能体上传文件",
      type: "mutation",
      input: JSON.stringify({
        fields: filterFields(fields),
        files: Object.keys(files),
        needAudit,
      }),
      output: needAudit ? "成功（已提交审核，文档已禁用）" : "成功",
      durationMs,
      status: "OK",
      ip: ip ? ip.toString() : "unknown",
      operator: user,
      timestamp: new Date(),
    });
    await em.persistAndFlush(operationLog);

  } catch (error: any) {
    const durationMs = Date.now() - start;
    const status = error.message?.includes("formidable")
      ? 400
      : error.message?.includes("aborted")
        ? 504
        : 500;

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
    } catch (logError) {
      console.error("日志记录失败：", logError);
    }

    res.status(status).json({ error: error.message || "服务异常" });
  }
}

