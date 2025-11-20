import { Cascade, EntitySchema } from "@mikro-orm/core";
import { UserConversations } from "src/server/db/entities/userConversations";
import { CURRENT_TIMESTAMP, DATETIME_TYPE } from "src/utils/orm";

// ==================== 类型定义 ====================

export interface FileNameWithImgurl {
  fileName: string;
  imgurl?: string;
}

// ==================== Report 章节文件关联实体 ====================

export class ReportSectionFileReference {
  id!: number;
  conversation!: UserConversations;
  outlineIndex!: number;
  sectionIndex!: number;
  sectionTitle!: string;
  fileNames!: FileNameWithImgurl[];
  createTime?: Date;

  constructor(init: {
    conversation: UserConversations;
    outlineIndex: number;
    sectionIndex: number;
    sectionTitle: string;
    fileNames: FileNameWithImgurl[];
    createTime?: Date;
  }) {
    this.conversation = init.conversation;
    this.outlineIndex = init.outlineIndex;
    this.sectionIndex = init.sectionIndex;
    this.sectionTitle = init.sectionTitle;
    this.fileNames = init.fileNames;
    this.createTime = init.createTime || new Date();
  }
}

// ==================== 数据库 Schema 定义 ====================

export const reportSectionFileReferenceEntitySchema = new EntitySchema<ReportSectionFileReference>({
  class: ReportSectionFileReference,
  tableName: "report_section_file_references",
  name: "report_section_file_references",
  indexes: [
    { properties: ["conversation"], name: "conversation_id_idx" },
    { properties: ["outlineIndex", "sectionIndex"], name: "outline_section_idx" },
    { properties: ["createTime"], name: "create_time_idx" },
  ],
});

// 主键
reportSectionFileReferenceEntitySchema.addPrimaryKey("id", Number);

// 关联对话表（ManyToOne）
reportSectionFileReferenceEntitySchema.addManyToOne("conversation", "UserConversations", {
  fieldName: "conversation_id",
  nullable: false,
  cascade: [Cascade.PERSIST, Cascade.REMOVE],
});

// 其他字段
reportSectionFileReferenceEntitySchema.addProperty("outlineIndex", Number, {
  nullable: false,
});
reportSectionFileReferenceEntitySchema.addProperty("sectionIndex", Number, {
  nullable: false,
});
reportSectionFileReferenceEntitySchema.addProperty("sectionTitle", String, {
  nullable: false,
});
reportSectionFileReferenceEntitySchema.addProperty("fileNames", "json", {
  nullable: false,
});
reportSectionFileReferenceEntitySchema.addProperty("createTime", Date, {
  columnType: DATETIME_TYPE,
  defaultRaw: CURRENT_TIMESTAMP,
});
