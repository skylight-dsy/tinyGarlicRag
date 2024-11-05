import { EntitySchema } from "@mikro-orm/core";
import { User } from "src/server/db/entities/user"; // 引用 User 实体
import { CURRENT_TIMESTAMP, DATETIME_TYPE } from "src/utils/orm";

// 定义 UnansweredQuestion 类，用于表示未回复的问题实体
export class UnansweredQuestion {
  id!: number; // 唯一标识符
  user!: User; // 关联用户
  question: string; // 问题内容
  knowledgeBase: string; // 知识库名称
  createdAt: Date; // 问题创建时间

  constructor(init: {
    user: User;
    question: string;
    knowledgeBase: string;
    createdAt?: Date;
  }) {
    this.user = init.user;
    this.question = init.question;
    this.knowledgeBase = init.knowledgeBase;
    this.createdAt = init.createdAt || new Date(); // 默认设置为当前时间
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

// 添加知识库字段
unansweredQuestionEntitySchema.addProperty("knowledgeBase", String);

// 添加创建时间字段，使用 DATETIME_TYPE 格式，默认值为当前时间
unansweredQuestionEntitySchema.addProperty("createdAt", Date, {
  columnType: DATETIME_TYPE,
  defaultRaw: CURRENT_TIMESTAMP,
});
