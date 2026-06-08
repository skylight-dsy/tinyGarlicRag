// src/server/db/entities/KnowledgeBaseAudit.ts
import { EntitySchema } from "@mikro-orm/core";
import { CURRENT_TIMESTAMP, DATETIME_TYPE } from "src/utils/orm";

import { KnowledgeBase } from "./knowledgeBase";
import { User } from "./user";

export enum AuditStatus {
  PENDING = "pending",
  APPROVED = "approved",
  REJECTED = "rejected",
  CANCELLED = "cancelled",
}

export enum AuditTriggerReason {
  CREATE = "create", // 首次创建提交
  UPDATE = "update", // 已发布后再次修改
  ADMIN_EDIT = "admin_edit", // 系统管理员代提编辑（自动通过）
}

export class KnowledgeBaseAudit {
  id!: number;
  knowledgeBaseId!: number;
  knowledgeBase?: KnowledgeBase;
  applicantId!: number;
  applicant?: User;
  status: AuditStatus;
  auditorId?: number;
  auditor?: User;
  auditTime?: Date;
  rejectReason?: string;
  remark?: string;
  triggerReason: AuditTriggerReason;
  beforeSnapshot?: string; // 审核字段在提交时的上一已批准快照（create 时 null）
  afterSnapshot?: string; // 审核字段在提交时的最新值
  editedAfterSnapshot?: string; // 系统管理员在审核详情页内联编辑后的快照
  createTime?: Date;
  updateTime?: Date;

  constructor(init: {
    knowledgeBaseId: number;
    applicantId: number;
    status?: AuditStatus;
    auditorId?: number;
    auditTime?: Date;
    rejectReason?: string;
    remark?: string;
    triggerReason?: AuditTriggerReason;
    beforeSnapshot?: string;
    afterSnapshot?: string;
    editedAfterSnapshot?: string;
    createTime?: Date;
    updateTime?: Date;
  }) {
    this.knowledgeBaseId = init.knowledgeBaseId;
    this.applicantId = init.applicantId;
    this.status = init.status ?? AuditStatus.PENDING;
    this.auditorId = init.auditorId;
    this.auditTime = init.auditTime;
    this.rejectReason = init.rejectReason;
    this.remark = init.remark;
    this.triggerReason = init.triggerReason ?? AuditTriggerReason.UPDATE;
    this.beforeSnapshot = init.beforeSnapshot;
    this.afterSnapshot = init.afterSnapshot;
    this.editedAfterSnapshot = init.editedAfterSnapshot;
    this.createTime = init.createTime || new Date();
    this.updateTime = init.updateTime || new Date();
  }
}

export const knowledgeBaseAuditEntitySchema = new EntitySchema<KnowledgeBaseAudit>({
  class: KnowledgeBaseAudit,
  name: "KnowledgeBaseAudit",
  tableName: "knowledge_base_audit",
  properties: {
    id: { type: "number", primary: true },
    knowledgeBaseId: { type: "number", nullable: false },
    knowledgeBase: {
      kind: "m:1",
      entity: () => KnowledgeBase,
      nullable: true,
      joinColumn: "knowledgeBaseId",
      referenceColumnName: "id",
    },
    applicantId: { type: "number", nullable: false },
    applicant: {
      kind: "m:1",
      entity: () => User,
      nullable: true,
      joinColumn: "applicantId",
      referenceColumnName: "id",
    },
    status: {
      type: "string",
      default: AuditStatus.PENDING,
    },
    auditorId: { type: "number", nullable: true },
    auditor: {
      kind: "m:1",
      entity: () => User,
      nullable: true,
      joinColumn: "auditorId",
      referenceColumnName: "id",
    },
    auditTime: { type: "Date", columnType: DATETIME_TYPE, nullable: true },
    rejectReason: { type: "string", nullable: true, length: 500 },
    remark: { type: "string", nullable: true, length: 500 },
    triggerReason: {
      type: "string",
      default: AuditTriggerReason.UPDATE,
      length: 32,
      fieldName: "trigger_reason",
    },
    beforeSnapshot: {
      type: "string",
      nullable: true,
      columnType: "text",
      fieldName: "before_snapshot",
    },
    afterSnapshot: {
      type: "string",
      nullable: true,
      columnType: "text",
      fieldName: "after_snapshot",
    },
    editedAfterSnapshot: {
      type: "string",
      nullable: true,
      columnType: "text",
      fieldName: "edited_after_snapshot",
    },
    createTime: { type: "Date", columnType: DATETIME_TYPE, defaultRaw: CURRENT_TIMESTAMP },
    updateTime: {
      type: "Date",
      columnType: DATETIME_TYPE,
      defaultRaw: CURRENT_TIMESTAMP,
      onUpdate: () => new Date(),
    },
  },
});
