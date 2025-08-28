import { Cascade, EntitySchema } from "@mikro-orm/core";
import { KnowledgeBase } from "src/server/db/entities/knowledgeBase";
import { User } from "src/server/db/entities/user";
import { CURRENT_TIMESTAMP, DATETIME_TYPE } from "src/utils/orm";

export class UnansweredQuestion {
  id!: number;
  user!: User;
  question: string;
  knowledgeBase!: KnowledgeBase;
  createdAt: Date;
  isProcessed: boolean;
  expertAnswer: string; // 新增字段

  constructor(init: {
    user: User;
    question: string;
    knowledgeBase: KnowledgeBase;
    createdAt?: Date;
    isProcessed?: boolean;
    expertAnswer?: string;
  }) {
    this.user = init.user;
    this.question = init.question;
    this.knowledgeBase = init.knowledgeBase;
    this.createdAt = init.createdAt || new Date();
    this.isProcessed = init.isProcessed ?? false;
    this.expertAnswer = init.expertAnswer ?? ""; // 默认空字符串
  }
}

// 使用 EntitySchema 创建 UnansweredQuestion 实体模式
export const unansweredQuestionEntitySchema = new EntitySchema({
  class: UnansweredQuestion,
  tableName: "unanswered_question",
  name: "unanswered_question",
});

// 主键 id
unansweredQuestionEntitySchema.addPrimaryKey("id", Number);

// 用户关联
unansweredQuestionEntitySchema.addManyToOne("user", "User", { nullable: false });

// 问题字段
unansweredQuestionEntitySchema.addProperty("question", String);

// 关联智能体 KnowledgeBase
unansweredQuestionEntitySchema.addManyToOne("knowledgeBase", "KnowledgeBase", {
  nullable: false,
  cascade: [Cascade.PERSIST, Cascade.REMOVE],
});

// 创建时间
unansweredQuestionEntitySchema.addProperty("createdAt", Date, {
  columnType: DATETIME_TYPE,
  defaultRaw: CURRENT_TIMESTAMP,
});

// 是否已处理
unansweredQuestionEntitySchema.addProperty("isProcessed", Boolean, {
  default: false,
});

// 新增专家回复字段，长文本
unansweredQuestionEntitySchema.addProperty("expertAnswer", String, {
  columnType: "mediumtext", 
  nullable: true,
});

