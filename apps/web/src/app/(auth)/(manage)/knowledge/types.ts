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
  isFavorite?: boolean;
  permission?: string;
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
