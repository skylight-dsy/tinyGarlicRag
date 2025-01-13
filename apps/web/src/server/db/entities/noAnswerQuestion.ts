import { Cascade, EntitySchema } from "@mikro-orm/core";
import { KnowledgeBase } from "src/server/db/entities/knowledgeBase"; // 引用 KnowledgeBase 实体
import { User } from "src/server/db/entities/user"; // 引用 User 实体
import { CURRENT_TIMESTAMP, DATETIME_TYPE } from "src/utils/orm";

// 定义 UnansweredQuestion 类，用于表示未回复的问题实体
export class UnansweredQuestion {
  id!: number; // 唯一标识符
  user!: User; // 关联用户
  question: string; // 问题内容
  knowledgeBase!: KnowledgeBase; // 关联知识库（使用 KnowledgeBase 实体）
  createdAt: Date; // 问题创建时间
  isProcessed: boolean; // 标记是否被处理

  constructor(init: {
    user: User;
    question: string;
    knowledgeBase: KnowledgeBase; // 修改为关联 KnowledgeBase 实体
    createdAt?: Date;
    isProcessed?: boolean;
  }) {
    this.user = init.user;
    this.question = init.question;
    this.knowledgeBase = init.knowledgeBase;
    this.createdAt = init.createdAt || new Date(); // 默认设置为当前时间
    this.isProcessed = init.isProcessed ?? false; // 默认为未处理
  }
}

// 使用 EntitySchema 创建 UnansweredQuestion 实体模式
export const unansweredQuestionEntitySchema = new EntitySchema({
  class: UnansweredQuestion,
  tableName: "unanswered_question",
  name: "unanswered_question",
});

// 设置主键 id
unansweredQuestionEntitySchema.addPrimaryKey("id", Number);

// 添加用户关联字段
unansweredQuestionEntitySchema.addManyToOne("user", "User", { nullable: false });

// 添加问题字段
unansweredQuestionEntitySchema.addProperty("question", String);

// 修改为关联知识库（使用 KnowledgeBase 实体）
unansweredQuestionEntitySchema.addManyToOne("knowledgeBase", "KnowledgeBase",
  {
    nullable: false,
    cascade: [Cascade.PERSIST, Cascade.REMOVE],
  });

// 添加创建时间字段，使用 DATETIME_TYPE 格式，默认值为当前时间
unansweredQuestionEntitySchema.addProperty("createdAt", Date, {
  columnType: DATETIME_TYPE,
  defaultRaw: CURRENT_TIMESTAMP,
});

// 添加 isProcessed 字段，表示是否被处理，布尔类型，默认值为 false
unansweredQuestionEntitySchema.addProperty("isProcessed", Boolean, {
  default: false,
});
