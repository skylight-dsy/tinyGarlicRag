import { Cascade, EntitySchema } from "@mikro-orm/core";
import { KnowledgeBase } from "src/server/db/entities/knowledgeBase"; // 引用 KnowledgeBase 实体
import { User } from "src/server/db/entities/user"; // 引用 User 实体
import { CURRENT_TIMESTAMP, DATETIME_TYPE } from "src/utils/orm";

// SatisfactoryQuestion 实体类定义
export class SatisfactoryQuestion {
  id!: number;

  user!: User; // 关联的用户

  question!: string; // 满意的问题（改为 longtext 类型）

  satisfactoryAnswer!: string; // 满意的回答（改为 longtext 类型）

  knowledgeBase!: KnowledgeBase; // 关联的智能体

  feedbackTime: Date; // 提交反馈的时间

  isProcessed: boolean; // 是否已处理

  constructor(init: {
    user: User;
    question: string;
    satisfactoryAnswer: string;
    knowledgeBase: KnowledgeBase;
    feedbackTime?: Date;
    isProcessed?: boolean;
  }) {
    this.user = init.user;
    this.question = init.question;
    this.satisfactoryAnswer = init.satisfactoryAnswer;
    this.knowledgeBase = init.knowledgeBase;
    this.feedbackTime = init.feedbackTime || new Date(); // 如果未传入则使用当前时间
    this.isProcessed = init.isProcessed ?? false; // 默认为未处理
  }
}

// satisfactoryQuestionEntitySchema 定义
export const satisfactoryQuestionEntitySchema = new EntitySchema({
  class: SatisfactoryQuestion,
  tableName: "satisfactory_question",
  name: "satisfactory_question",
});

// 定义主键
satisfactoryQuestionEntitySchema.addPrimaryKey("id", Number);

// 添加与 User 的关联关系
satisfactoryQuestionEntitySchema.addManyToOne("user", "User", { nullable: false });

// 添加问题字段，改为 longtext 类型
satisfactoryQuestionEntitySchema.addProperty("question", "longtext", {
  columnType: "longtext",
});

// 添加满意回答字段，改为 longtext 类型
satisfactoryQuestionEntitySchema.addProperty("satisfactoryAnswer", "longtext", {
  columnType: "longtext",
});

// 添加与 KnowledgeBase 实体的关联关系
satisfactoryQuestionEntitySchema.addManyToOne("knowledgeBase", "KnowledgeBase", {
  nullable: false,
  cascade: [Cascade.PERSIST, Cascade.REMOVE],
});

// 添加反馈时间字段，设置默认值为当前时间
satisfactoryQuestionEntitySchema.addProperty("feedbackTime", Date, {
  columnType: DATETIME_TYPE,
  defaultRaw: CURRENT_TIMESTAMP,
});

// 添加 isProcessed 字段，表示是否已处理，布尔类型，默认值为 false
satisfactoryQuestionEntitySchema.addProperty("isProcessed", Boolean, {
  default: false,
});
