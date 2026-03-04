import { Cascade, EntitySchema } from "@mikro-orm/core";
import { UserConversations } from "src/server/db/entities/userConversations";
import { CURRENT_TIMESTAMP, DATETIME_TYPE } from "src/utils/orm";

// ==================== 类型定义 ====================

export interface FileNameWithImgurl {
  fileName: string;
  imgurl?: string;
}

// 知识库引用
export interface KnowledgeBaseReference {
  knowledgeBaseId: number; // 知识库 ID（本地数据库）
  remoteKnowledgeBaseId?: string; // 远程知识库 ID
  name: string; // 知识库名称
}

// 引用来源类型
export type ReferenceSourceType = "local" | "knowledgeBase";

// 引用项
export interface ReferenceItem {
  id: string; // 唯一标识
  sourceType: ReferenceSourceType; // 来源类型
  name: string; // 名称
  size?: string; // 文件大小（本地文件）
  knowledgeBaseId?: number; // 知识库 ID
  remoteKnowledgeBaseId?: string; // 远程知识库 ID
  mode: "full" | "chapters"; // 引用模式：全文 或 引用至章节
  selectedChapters: string[]; // 选中的章节 key
  imgurl?: string; // 图片地址（本地文件）
}

// ==================== Report 章节文件关联实体 ====================

export class ReportSectionFileReference {
  id!: number;
  conversation!: UserConversations;
  outlineIndex!: number;
  sectionIndex!: number;
  sectionTitle!: string;
  fileNames!: FileNameWithImgurl[];
  knowledgeBaseIds?: number[]; // 关联的知识库 ID 列表
  references?: ReferenceItem[]; // 完整的引用列表（包含本地文件和知识库）
  createTime?: Date;

  constructor(init: {
    conversation: UserConversations;
    outlineIndex: number;
    sectionIndex: number;
    sectionTitle: string;
    fileNames: FileNameWithImgurl[];
    knowledgeBaseIds?: number[];
    references?: ReferenceItem[];
    createTime?: Date;
  }) {
    this.conversation = init.conversation;
    this.outlineIndex = init.outlineIndex;
    this.sectionIndex = init.sectionIndex;
    this.sectionTitle = init.sectionTitle;
    this.fileNames = init.fileNames;
    this.knowledgeBaseIds = init.knowledgeBaseIds;
    this.references = init.references;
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
// 新增：知识库 ID 列表
reportSectionFileReferenceEntitySchema.addProperty("knowledgeBaseIds", "json", {
  nullable: true,
});
// 新增：完整引用列表
reportSectionFileReferenceEntitySchema.addProperty("references", "json", {
  nullable: true,
});
reportSectionFileReferenceEntitySchema.addProperty("createTime", Date, {
  columnType: DATETIME_TYPE,
  defaultRaw: CURRENT_TIMESTAMP,
});
