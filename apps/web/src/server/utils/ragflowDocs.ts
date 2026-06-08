// RAGFlow 文档状态/删除操作的统一封装。
// 所有调用都带 Bearer 鉴权（对齐 removeFile.ts / fetchKbDocuments.ts）。
// 出错只返回 success=false + error，由调用方决定是否阻断主流程。

import fetch from "node-fetch";

const API_KEY = "ragflow-NlYWJiYzk2YzY4NDExZWY4NjNhMDA1MD";
const CHANGE_STATUS_URL = process.env.REMOTE_URL
  ? process.env.REMOTE_URL + "/v1/document/change_status"
  : undefined;
const RM_URL = process.env.REMOTE_URL
  ? process.env.REMOTE_URL + "/v1/document/rm"
  : undefined;

export interface DocOpResult {
  docId: string;
  success: boolean;
  error?: string;
}

async function changeStatus(docId: string, status: "0" | "1"): Promise<DocOpResult> {
  if (!CHANGE_STATUS_URL) return { docId, success: false, error: "远程状态变更地址未配置" };
  try {
    const res = await fetch(CHANGE_STATUS_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${API_KEY}`,
      },
      body: JSON.stringify({ doc_id: docId, status }),
    });
    if (!res.ok) return { docId, success: false, error: await res.text() };
    return { docId, success: true };
  } catch (e) {
    return { docId, success: false, error: e instanceof Error ? e.message : String(e) };
  }
}

export const disableDocument = (docId: string) => changeStatus(docId, "0");
export const enableDocument = (docId: string) => changeStatus(docId, "1");

export async function removeDocument(docId: string): Promise<DocOpResult> {
  if (!RM_URL) return { docId, success: false, error: "远程删除地址未配置" };
  try {
    const res = await fetch(RM_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${API_KEY}`,
      },
      body: JSON.stringify({ doc_id: docId }),
    });
    if (!res.ok) return { docId, success: false, error: await res.text() };
    return { docId, success: true };
  } catch (e) {
    return { docId, success: false, error: e instanceof Error ? e.message : String(e) };
  }
}

export async function batchOp(
  docIds: string[],
  op: (id: string) => Promise<DocOpResult>,
): Promise<{ ok: string[]; failed: string[]; errors: Record<string, string> }> {
  if (docIds.length === 0) return { ok: [], failed: [], errors: {} };
  const results = await Promise.allSettled(docIds.map(op));
  const ok: string[] = [];
  const failed: string[] = [];
  const errors: Record<string, string> = {};
  results.forEach((r, i) => {
    const id = docIds[i];
    if (r.status === "fulfilled") {
      if (r.value.success) ok.push(id);
      else {
        failed.push(id);
        if (r.value.error) errors[id] = r.value.error;
      }
    } else {
      failed.push(id);
      errors[id] = r.reason?.message ?? "未知错误";
    }
  });
  return { ok, failed, errors };
}
