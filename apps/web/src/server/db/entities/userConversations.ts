import { Cascade, EntitySchema } from "@mikro-orm/core";
import { DocItem } from "src/models/message";
import { KnowledgeBase } from "src/server/db/entities/knowledgeBase";
import { User } from "src/server/db/entities/user";
import { CURRENT_TIMESTAMP, DATETIME_TYPE } from "src/utils/orm";

// 新增类型
export interface FileNameWithImgurl {
  fileName: string;
  imgurl?: string;
}

export interface SubSection {
  title: string;
  content: string;
  subSections?: SubSection[];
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
  expertAnswer?: string; // 新增专家回复字段
  report?: Report;
  isProcessed: boolean;
  conversationId: string;
  think?: string;
  thinkTime?: number;
  disliked?: number;
  createTime?: Date;
  docs?: DocItem[];
  fileNames?: FileNameWithImgurl[];

  constructor(init: {
    user: User;
    knowledgeBase?: KnowledgeBase | null;
    question: string;
    answer: string;
    expertAnswer?: string; // 新增
    report?: Report;
    isProcessed?: boolean;
    conversationId: string;
    think?: string;
    thinkTime?: number;
    disliked?: number;
    createTime?: Date;
    docs?: DocItem[];
    fileNames?: FileNameWithImgurl[];
  }) {
    this.user = init.user;
    this.knowledgeBase = init.knowledgeBase ?? null;
    this.question = init.question;
    this.answer = init.answer;
    this.expertAnswer = init.expertAnswer ?? ""; // 默认空字符串
    this.report = init.report;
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

// 新增专家回复字段
conversationEntitySchema.addProperty("expertAnswer", 
  String,
  { columnType: "mediumtext", nullable: true },
);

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
conversationEntitySchema.addProperty("report", "json", { nullable: true });
