import fetch from "node-fetch";

import { AuditDocument } from "./auditFields";

interface RagflowDoc {
  id: string;
  name: string;
}

interface RagflowDocListResponse {
  retcode?: number;
  retmsg?: string;
  data?: {
    docs?: RagflowDoc[];
    total?: number;
  };
}

const API_URL = process.env.REMOTE_URL + "/v1/document/list";
const API_KEY = "ragflow-NlYWJiYzk2YzY4NDExZWY4NjNhMDA1MD";

// 拉取一个 KB 的文档清单（仅返回 id+name，供审核 diff 使用）
// 出错或上游异常时返回 null，调用方应回退到"未捕获"语义而非阻断主流程
export async function fetchKbDocuments(remoteKbId: string | undefined): Promise<AuditDocument[] | null> {
  if (!remoteKbId) return null;
  try {
    const url = new URL(API_URL);
    url.searchParams.append("kb_id", remoteKbId);
    url.searchParams.append("page", "1");
    url.searchParams.append("page_size", "1000");
    url.searchParams.append("orderby", "create_date");
    url.searchParams.append("desc", "true");

    const res = await fetch(url.toString(), {
      method: "GET",
      headers: { Authorization: `Bearer ${API_KEY}` },
    });
    if (!res.ok) return null;
    const json = await res.json() as RagflowDocListResponse;
    if (json?.retcode !== undefined && json.retcode !== 0) return null;
    const docs = json?.data?.docs ?? [];
    return docs.map((d) => ({ id: d.id, name: d.name }));
  } catch {
    return null;
  }
}
