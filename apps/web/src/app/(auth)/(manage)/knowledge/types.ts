// Components/types.ts

export enum AuditStatus {
  PENDING = "pending",
  APPROVED = "approved",
  REJECTED = "rejected",
  CANCELLED = "cancelled",
}

export const auditStatusConfig = {
  [AuditStatus.PENDING]: { text: "待审核", color: "#faad14" },
  [AuditStatus.APPROVED]: { text: "已通过", color: "#52c41a" },
  [AuditStatus.REJECTED]: { text: "未通过", color: "#ff4d4f" },
  [AuditStatus.CANCELLED]: { text: "已取消", color: "#8c8c8c" },
};

export enum PublishStatus {
  DRAFT = "draft",
  PUBLISHED = "published",
  TAKEDOWN = "takedown",
  BANNED = "banned",
}

export const publishStatusConfig = {
  [PublishStatus.DRAFT]: { text: "草稿", color: "#8c8c8c" },
  [PublishStatus.PUBLISHED]: { text: "已发布", color: "#52c41a" },
  [PublishStatus.TAKEDOWN]: { text: "已下架", color: "#faad14" },
  [PublishStatus.BANNED]: { text: "已封禁", color: "#434343" },
};

export enum AuditTriggerReason {
  CREATE = "create",
  UPDATE = "update",
  ADMIN_EDIT = "admin_edit",
}

export const auditTriggerReasonConfig = {
  [AuditTriggerReason.CREATE]: { text: "新建提审", color: "#1677ff" },
  [AuditTriggerReason.UPDATE]: { text: "更新提审", color: "#722ed1" },
  [AuditTriggerReason.ADMIN_EDIT]: { text: "代提编辑", color: "#13c2c2" },
};

// 前端镜像后端的审核字段常量，用于差异检测
export const KB_AUDIT_FIELDS = ["name", "description", "permission", "coverImage"] as const;
export const KBLLM_AUDIT_FIELDS = ["systemPrompt", "prologue", "emptyResponse", "prompt"] as const;
export const DATASET_AUDIT_FIELD = "documents";
export type KBAuditFieldKey = (typeof KB_AUDIT_FIELDS)[number];
export type KBLLMAuditFieldKey = (typeof KBLLM_AUDIT_FIELDS)[number];
export type AuditFieldKey = KBAuditFieldKey | KBLLMAuditFieldKey | typeof DATASET_AUDIT_FIELD;

export const auditFieldLabels: Record<AuditFieldKey, string> = {
  name: "名称",
  description: "描述",
  permission: "权限",
  coverImage: "封面",
  systemPrompt: "系统提示词",
  prologue: "开场白",
  emptyResponse: "无答案回复",
  prompt: "提示词模板",
  documents: "数据集",
};

export interface AuditDocument {
  id: string;
  name: string;
}

export interface AuditSnapshot {
  name?: string;
  description?: string;
  permission?: string;
  coverImage?: string;
  systemPrompt?: string;
  prologue?: string;
  emptyResponse?: string;
  prompt?: string;
  documents?: AuditDocument[];
}

export interface KnowledgeBase {
  id: number;
  name: string;
  description?: string;
  createTime?: Date;
  updateTime?: Date;
  knowledgeBaseId?: string;
  creator?: {
    name: string;
    department: string;
  };
  isPublished?: boolean;
  publishStatus?: PublishStatus;
  isFavorite?: boolean;
  permission?: string;
  latestAuditStatus?: AuditStatus | null;
  hasPendingAudit?: boolean;
  hasRejectedAudit?: boolean;
  lastRejectReason?: string | null;
  lastRejectTime?: Date | null;
}

export interface AuditRecord {
  id: number;
  knowledgeBaseId: number;
  knowledgeBase?: {
    id: number;
    name: string;
    description?: string | null;
    coverImage?: string | null;
    knowledgeBaseId?: string | null; // 远程后端返回的智能体ID
  } | null;
  applicant?: {
    id: number;
    name: string;
    department?: {
      name: string;
    } | null;
  } | null;
  status: AuditStatus;
  triggerReason?: AuditTriggerReason | null;
  createTime?: Date | null;
  auditTime?: Date | null;
  rejectReason?: string | null;
}


export interface AuditCounts {
  pending: number;
  approved: number;
  rejected: number;
  cancelled: number;
  total: number;
}

export type SortType = "default" | "createTime" | "department" | "creator" | "permission";
