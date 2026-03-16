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
    createTime: { type: "Date", columnType: DATETIME_TYPE, defaultRaw: CURRENT_TIMESTAMP },
    updateTime: {
      type: "Date",
      columnType: DATETIME_TYPE,
      defaultRaw: CURRENT_TIMESTAMP,
      onUpdate: () => new Date(),
    },
  },
});
