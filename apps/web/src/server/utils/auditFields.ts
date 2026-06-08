// 智能体审核字段定义 + 快照/diff 工具
// Phase 1 范围内：KB 列（name/description/permission/coverImage）走完整双版本；
// KBLLM 列（systemPrompt/prologue/emptyResponse/prompt）记 diff 但暂不做远端延迟。

import { KnowledgeBase } from "src/server/db/entities/knowledgeBase";
import { KnowledgeBaseLLM } from "src/server/db/entities/knowledgeBaseLLM";

export const KB_AUDIT_FIELDS = ["name", "description", "permission", "coverImage"] as const;
export const KBLLM_AUDIT_FIELDS = ["systemPrompt", "prologue", "emptyResponse", "prompt"] as const;
export const DATASET_AUDIT_FIELD = "documents";
export const NON_AUDIT_FIELDS = [
  "temperature",
  "maxTokens",
  "embedModel",
  "parserId",
  "topN",
  "useRaptor",
] as const;

export type KbAuditFieldKey = typeof KB_AUDIT_FIELDS[number];
export type KbLlmAuditFieldKey = typeof KBLLM_AUDIT_FIELDS[number];
export type AuditFieldKey = KbAuditFieldKey | KbLlmAuditFieldKey | typeof DATASET_AUDIT_FIELD;

export interface AuditDocument {
  id: string;
  name: string;
}

export interface AuditSnapshot {
  // KB 字段
  name?: string;
  description?: string;
  permission?: string;
  coverImage?: string;
  // KBLLM 字段
  systemPrompt?: string;
  prologue?: string;
  emptyResponse?: string;
  prompt?: string;
  // 数据集字段（spec 3.1）—— 文档列表（仅记录 id+name；可用于 diff 渲染）
  documents?: AuditDocument[];
}

export function buildSnapshot(
  kb: Partial<KnowledgeBase>,
  llm?: Partial<KnowledgeBaseLLM>,
  documents?: AuditDocument[],
): AuditSnapshot {
  return {
    name: kb.name,
    description: kb.description,
    permission: kb.permission,
    coverImage: kb.coverImage,
    systemPrompt: llm?.systemPrompt,
    prologue: llm?.prologue,
    emptyResponse: llm?.emptyResponse,
    prompt: llm?.prompt,
    documents,
  };
}

export function serializeSnapshot(snap: AuditSnapshot | null | undefined): string | undefined {
  if (!snap) return undefined;
  return JSON.stringify(snap);
}

export function parseSnapshot(serialized: string | null | undefined): AuditSnapshot | null {
  if (!serialized) return null;
  try {
    return JSON.parse(serialized) as AuditSnapshot;
  } catch {
    return null;
  }
}

export function diffSnapshots(
  before: AuditSnapshot | null,
  after: AuditSnapshot | null,
): AuditFieldKey[] {
  const changed: AuditFieldKey[] = [];
  const scalarKeys: AuditFieldKey[] = [...KB_AUDIT_FIELDS, ...KBLLM_AUDIT_FIELDS];
  for (const key of scalarKeys) {
    const b = (before?.[key as keyof AuditSnapshot] ?? null) as unknown;
    const a = (after?.[key as keyof AuditSnapshot] ?? null) as unknown;
    if (((b as string) ?? "") !== ((a as string) ?? "")) changed.push(key);
  }
  // 数据集 diff：按 id 集合比较
  const beforeIds = new Set((before?.documents ?? []).map((d) => d.id));
  const afterIds = new Set((after?.documents ?? []).map((d) => d.id));
  if (
    beforeIds.size !== afterIds.size
    || [...beforeIds].some((id) => !afterIds.has(id))
    || [...afterIds].some((id) => !beforeIds.has(id))
  ) {
    changed.push(DATASET_AUDIT_FIELD);
  }
  return changed;
}

export function diffDocuments(
  before: AuditDocument[] | undefined,
  after: AuditDocument[] | undefined,
): { added: AuditDocument[]; removed: AuditDocument[] } {
  const b = before ?? [];
  const a = after ?? [];
  const beforeMap = new Map(b.map((d) => [d.id, d]));
  const afterMap = new Map(a.map((d) => [d.id, d]));
  const added: AuditDocument[] = [];
  const removed: AuditDocument[] = [];
  for (const [id, doc] of afterMap) if (!beforeMap.has(id)) added.push(doc);
  for (const [id, doc] of beforeMap) if (!afterMap.has(id)) removed.push(doc);
  return { added, removed };
}

export function isAuditField(key: string): key is AuditFieldKey {
  return (KB_AUDIT_FIELDS as readonly string[]).includes(key)
    || (KBLLM_AUDIT_FIELDS as readonly string[]).includes(key)
    || key === DATASET_AUDIT_FIELD;
}
