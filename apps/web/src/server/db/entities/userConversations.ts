import { Cascade, EntitySchema } from "@mikro-orm/core";
import { DocItem } from "src/models/message";
import { KnowledgeBase } from "src/server/db/entities/knowledgeBase";
import { User } from "src/server/db/entities/user";
import { CURRENT_TIMESTAMP, DATETIME_TYPE } from "src/utils/orm";

export class UserConversations {
  id!: number;
  user!: User; // 关联用户表
  knowledgeBase: KnowledgeBase | null; // 关联智能体表，允许为空
  question: string;
  answer: string;
  isProcessed: boolean; // 是否已处理
  conversationId: string; // 对话 ID
  think?: string;
  thinkTime?: number;
  disliked?: number; // 点赞或点踩
  createTime?: Date;
  docs?: DocItem[]; // 新增字段：文档数组
  fileNames?: string[]; // 新增字段：文件名数组

  constructor(init: {
    user: User;
    knowledgeBase?: KnowledgeBase | null; // 可选或为空
    question: string;
    answer: string;
    isProcessed?: boolean; // 默认为 false
    conversationId: string;
    think?: string;
    thinkTime?: number;
    disliked?: number;
    createTime?: Date;
    docs?: DocItem[]; // 初始化文档数据
    fileNames?: string[]; // 初始化文件名数组
  }) {
    this.user = init.user;
    this.knowledgeBase = init.knowledgeBase ?? null; //
    this.question = init.question;
    this.answer = init.answer;
    this.isProcessed = init.isProcessed ?? false; // 默认未处理
    this.conversationId = init.conversationId;
    this.disliked = init.disliked;
    this.think = init.think;
    this.thinkTime = init.thinkTime;
    this.createTime = init.createTime || new Date();
    this.docs = init.docs; // 初始化文档数据
    this.fileNames = init.fileNames; // 初始化文件名数组
  }
}

export const conversationEntitySchema = new EntitySchema<UserConversations>({
  class: UserConversations,
  tableName: "user_conversations",
  name: "user_conversations",
  // 添加索引配置
  indexes: [
    {
      properties: ["conversationId"], // 索引 conversationId
      name: "conversation_id_idx",
    },
    {
      properties: ["createTime"], // 索引 createTime
      name: "create_time_idx",
    },
    {
      properties: ["user"], // 索引 user_id
      name: "user_id_idx",
    },
    {
      properties: ["knowledgeBase"], // 索引 knowledge_base_id
      name: "knowledge_base_id_idx",
    },
  ],
});

// 主键
conversationEntitySchema.addPrimaryKey("id", Number);

// 关联用户表（ManyToOne）
conversationEntitySchema.addManyToOne("user", "User", {
  fieldName: "user_id", // 数据库中的字段名
  nullable: false, // 外键不能为空
});

// 关联智能体表（ManyToOne）
conversationEntitySchema.addManyToOne("knowledgeBase", "KnowledgeBase", {
  fieldName: "knowledge_base_id", // 数据库中的字段名
  nullable: true, // 外键允许为空
  cascade: [Cascade.PERSIST, Cascade.REMOVE],
});

// 其他字段
conversationEntitySchema.addProperty("question", "text");
conversationEntitySchema.addProperty("answer", "text");

// 新增布尔字段：是否已处理
conversationEntitySchema.addProperty("isProcessed", Boolean, {
  default: false, // 默认为未处理
});

// 关联对话 ID 字段
conversationEntitySchema.addProperty("conversationId", String);

conversationEntitySchema.addProperty("think", "text", { nullable: true });
conversationEntitySchema.addProperty("thinkTime", Number, { nullable: true });

// 点赞或点踩
conversationEntitySchema.addProperty("disliked", Number, { nullable: true });

// 创建时间字段
conversationEntitySchema.addProperty("createTime", Date, {
  columnType: DATETIME_TYPE,
  defaultRaw: CURRENT_TIMESTAMP,
});

conversationEntitySchema.addProperty("docs", "json", {
  nullable: true, // 可为空
});

conversationEntitySchema.addProperty("fileNames", "json", {
  nullable: true, // 可为空
});
