import { Cascade, EntitySchema } from "@mikro-orm/core";
import { DocItem } from "src/models/message";
import { KnowledgeBase } from "src/server/db/entities/knowledgeBase";
import { User } from "src/server/db/entities/user";
import { CURRENT_TIMESTAMP, DATETIME_TYPE } from "src/utils/orm";

// 新增类型
export interface FileNameWithImgurl {
  fileName: string;
  imgurl?: string; // base64字符串，可选
}

export interface SubSection {
  title: string;
  content: string;
  subSections?: SubSection[]; // 递归支持多级
}

export interface ReportSection {
  title: string;
  content: string;
  subSections?: SubSection[];
}
export interface ReportOutlineItem {
  title: string;
  sections: ReportSection[];
}
export interface Report {
  outline: ReportOutlineItem[];
}

export class UserConversations {
  id!: number;
  user!: User;
  knowledgeBase: KnowledgeBase | null;
  question: string;
  answer: string;
  report?: Report; // <--- 新增结构化大纲字段
  isProcessed: boolean;
  conversationId: string;
  think?: string;
  thinkTime?: number;
  disliked?: number;
  createTime?: Date;
  docs?: DocItem[]; // 新增字段：文档数组
  fileNames?: FileNameWithImgurl[]; // 现在是对象数组

  constructor(init: {
    user: User;
    knowledgeBase?: KnowledgeBase | null;
    question: string;
    answer: string;
    report?: Report; // <--- 新增
    isProcessed?: boolean;
    conversationId: string;
    think?: string;
    thinkTime?: number;
    disliked?: number;
    createTime?: Date;
    docs?: DocItem[]; // 初始化文档数据
    fileNames?: FileNameWithImgurl[]; // 初始化对象数组
  }) {
    this.user = init.user;
    this.knowledgeBase = init.knowledgeBase ?? null;
    this.question = init.question;
    this.answer = init.answer;
    this.report = init.report; // <--- 新增
    this.isProcessed = init.isProcessed ?? false;
    this.conversationId = init.conversationId;
    this.disliked = init.disliked;
    this.think = init.think;
    this.thinkTime = init.thinkTime;
    this.createTime = init.createTime || new Date();
    this.docs = init.docs;
    this.fileNames = init.fileNames;
  }
}
export const conversationEntitySchema = new EntitySchema<UserConversations>({
  class: UserConversations,
  tableName: "user_conversations",
  name: "user_conversations",
  indexes: [
    { properties: ["conversationId"], name: "conversation_id_idx" },
    { properties: ["createTime"], name: "create_time_idx" },
    { properties: ["user"], name: "user_id_idx" },
    { properties: ["knowledgeBase"], name: "knowledge_base_id_idx" },
  ],
});

// 主键
conversationEntitySchema.addPrimaryKey("id", Number);

// 关联用户表（ManyToOne）
conversationEntitySchema.addManyToOne("user", "User", {
  fieldName: "user_id",
  nullable: false,
});

// 关联智能体表（ManyToOne）
conversationEntitySchema.addManyToOne("knowledgeBase", "KnowledgeBase", {
  fieldName: "knowledge_base_id",
  nullable: true,
  cascade: [Cascade.PERSIST, Cascade.REMOVE],
});

// 其他字段
conversationEntitySchema.addProperty("question", "text");
conversationEntitySchema.addProperty("answer", "text");
conversationEntitySchema.addProperty("isProcessed", Boolean, { default: false });
conversationEntitySchema.addProperty("conversationId", String);
conversationEntitySchema.addProperty("think", "text", { nullable: true });
conversationEntitySchema.addProperty("thinkTime", Number, { nullable: true });
conversationEntitySchema.addProperty("disliked", Number, { nullable: true });
conversationEntitySchema.addProperty("createTime", Date, {
  columnType: DATETIME_TYPE,
  defaultRaw: CURRENT_TIMESTAMP,
});
conversationEntitySchema.addProperty("docs", "json", { nullable: true });
conversationEntitySchema.addProperty("fileNames", "json", { nullable: true });

conversationEntitySchema.addProperty("report", "json", {
  nullable: true, // 可为空
});
