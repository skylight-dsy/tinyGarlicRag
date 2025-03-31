import { Cascade, EntitySchema } from "@mikro-orm/core";
import { KnowledgeBase } from "src/server/db/entities/knowledgeBase";
import { User } from "src/server/db/entities/user";
import { CURRENT_TIMESTAMP, DATETIME_TYPE } from "src/utils/orm";

export class UserConversations {
  id!: number;
  user!: User; // 关联用户表
  knowledgeBase!: KnowledgeBase; // 关联智能体表
  question: string;
  answer: string;
  isProcessed: boolean; // 新增字段：是否已处理
  createTime?: Date;

  constructor(init: {
    user: User;
    knowledgeBase: KnowledgeBase;
    question: string;
    answer: string;
    isProcessed?: boolean; // 新增字段，默认为 false
    createTime?: Date;
  }) {
    this.user = init.user;
    this.knowledgeBase = init.knowledgeBase;
    this.question = init.question;
    this.answer = init.answer;
    this.isProcessed = init.isProcessed ?? false; // 默认未处理
    this.createTime = init.createTime || new Date();
  }
}

export const conversationEntitySchema = new EntitySchema<UserConversations>({
  class: UserConversations,
  tableName: "user_conversations",
  name: "user_conversations",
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
  nullable: false, // 外键不能为空
  cascade: [Cascade.PERSIST, Cascade.REMOVE],
});

// 其他字段
conversationEntitySchema.addProperty("question", String);
conversationEntitySchema.addProperty("answer", "text");

// 新增布尔字段：是否已处理
conversationEntitySchema.addProperty("isProcessed", Boolean, {
  default: false, // 默认为未处理
});

// 创建时间字段
conversationEntitySchema.addProperty("createTime", Date, {
  columnType: DATETIME_TYPE,
  defaultRaw: CURRENT_TIMESTAMP,
});
