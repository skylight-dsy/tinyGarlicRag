// pages/api/upload.ts

import { EntityManager } from "@mikro-orm/core";
import FormData from "form-data";
import formidable from "formidable";
import fs from "fs";
import type { NextApiRequest, NextApiResponse } from "next";
import fetch from "node-fetch";
import { KnowledgeBase, PublishStatus } from "src/server/db/entities/knowledgeBase";
import { AuditStatus, AuditTriggerReason, KnowledgeBaseAudit } from "src/server/db/entities/KnowledgeBaseAudit";
import { OperationLog } from "src/server/db/entities/operationLog";
import {
  AuditDocument,
  AuditSnapshot,
  parseSnapshot,
  serializeSnapshot,
} from "src/server/utils/auditFields";
import { batchOp, disableDocument } from "src/server/utils/ragflowDocs";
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

function filterFields(fields: formidable.Fields) {
  const filtered: Record<string, any> = {};
  for (const key in fields) {
    if (["password", "token"].includes(key)) continue;
    filtered[key] = fields[key];
  }
  return filtered;
}

function getFieldValue(field: string | string[] | undefined): string | undefined {
  if (Array.isArray(field)) return field[0];
  return field;
}

function extractUploadedDocs(output: any): AuditDocument[] {
  if (!output) return [];
  const data = Array.isArray(output.data) ? output.data : (output.data ? [output.data] : []);
  return data
    .map((d: any) => {
      const id: string | undefined = d?.id || d?.doc_id;
      const name: string = d?.name || d?.original_filename || d?.filename || "未命名文件";
      return id ? { id, name } : null;
    })
    .filter((d: AuditDocument | null): d is AuditDocument => d !== null);
}

function mergeDocs(base: AuditDocument[], add: AuditDocument[]): AuditDocument[] {
  const map = new Map<string, AuditDocument>();
  for (const d of base) map.set(d.id, d);
  for (const d of add) map.set(d.id, d);
  return [...map.values()];
}

// 已发布 KB：把新上传文档登记进审核流。合并到现有 PENDING，否则新建。
async function recordUploadAudit(
  em: EntityManager,
  knowledgeBase: KnowledgeBase,
  applicantId: number,
  uploadedDocs: AuditDocument[],
): Promise<number | undefined> {
  if (uploadedDocs.length === 0) return undefined;

  const publishedSnap: AuditSnapshot | null = parseSnapshot(knowledgeBase.publishedSnapshot);
  const baselineDocs = publishedSnap?.documents ?? [];

  const existing = await em.findOne(KnowledgeBaseAudit, {
    knowledgeBaseId: knowledgeBase.id,
    status: AuditStatus.PENDING,
  });

  const names = uploadedDocs.map((d) => d.name).join("、");

  if (existing) {
    const existingAfter = parseSnapshot(existing.afterSnapshot)
      ?? publishedSnap
      ?? { documents: baselineDocs };
    const merged = mergeDocs(existingAfter.documents ?? baselineDocs, uploadedDocs);
    existing.afterSnapshot = serializeSnapshot({ ...existingAfter, documents: merged });
    existing.updateTime = new Date();
    existing.remark = (existing.remark ?? "")
      + (existing.remark ? "；" : "")
      + `新增文件：${names}`;
    await em.persistAndFlush(existing);
    return existing.id;
  }

  const beforeSnap: AuditSnapshot = publishedSnap ?? { documents: baselineDocs };
  const afterSnap: AuditSnapshot = {
    ...beforeSnap,
    documents: mergeDocs(baselineDocs, uploadedDocs),
  };

  const audit = new KnowledgeBaseAudit({
    knowledgeBaseId: knowledgeBase.id,
    applicantId,
    status: AuditStatus.PENDING,
    remark: `新增数据集文件：${names}`,
    triggerReason: AuditTriggerReason.UPDATE,
    beforeSnapshot: serializeSnapshot(beforeSnap),
    afterSnapshot: serializeSnapshot(afterSnap),
  });
  await em.persistAndFlush(audit);
  return audit.id;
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

  const auth = await requireAuth(req, res);
  if (!auth) return;
  const { user, userId } = auth;

  let files: formidable.Files = {};
  let needAudit = false;
  let auditId: number | undefined;

  try {
    const { fields, files: parsedFiles } = await parseForm(req);
    files = parsedFiles;

    // 审核闸口：仅已发布的 KB 走数据集审核；草稿态自由编辑；封禁拒收。
    const kbId = getFieldValue(fields.kb_id);
    let knowledgeBase: KnowledgeBase | null = null;
    if (kbId) {
      knowledgeBase = await em.findOne(KnowledgeBase, { knowledgeBaseId: kbId });
      if (knowledgeBase) {
        if (knowledgeBase.publishStatus === PublishStatus.BANNED) {
          res.status(403).json({ error: "该智能体已被永久封禁，无法上传文件" });
          return;
        }
        if (knowledgeBase.publishStatus === PublishStatus.PUBLISHED) {
          needAudit = true;
        }
      }
    }

    const formData = new FormData();
    for (const key in fields) {
      const val = fields[key];
      if (Array.isArray(val)) val.forEach((v) => formData.append(key, v));
      else if (val !== undefined) formData.append(key, val as string);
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

    const contentType = response.headers.get("content-type") || "";
    if (contentType.includes("application/json")) {
      const output = await response.json();
      const ragflowOk = (output)?.retcode === undefined || (output).retcode === 0;

      let disabled: string[] = [];
      let disableFailed: string[] = [];

      if (needAudit && knowledgeBase && ragflowOk) {
        const uploadedDocs = extractUploadedDocs(output);
        if (uploadedDocs.length > 0) {
          // 1. 先在 RAGFlow 上禁用，确保端用户不会看到未审核的文件
          const disableResult = await batchOp(uploadedDocs.map((d) => d.id), disableDocument);
          disabled = disableResult.ok;
          disableFailed = disableResult.failed;
          if (disableFailed.length > 0) {
            console.warn(`部分新上传文档禁用失败: ${disableFailed.join(", ")}`);
          }
          // 2. 再登记/合并审核行
          auditId = await recordUploadAudit(em, knowledgeBase, userId, uploadedDocs);
        }
      }

      res.status(response.status).json({
        ...output,
        needAudit,
        auditId,
        disabledDocIds: disabled,
        failedDocIds: disableFailed,
        auditMessage: needAudit
          ? disableFailed.length > 0
            ? `文件上传成功，已提交审核。${disabled.length} 个文档已暂时禁用，${disableFailed.length} 个禁用失败，请联系管理员排查`
            : "文件上传成功，已提交审核，文档暂时禁用，待审核通过后启用"
          : undefined,
      });
    } else {
      const arrayBuffer = await response.arrayBuffer();
      const buffer = Buffer.from(arrayBuffer);
      res.status(response.status);
      res.setHeader("Content-Type", contentType);
      res.end(buffer);
    }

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
