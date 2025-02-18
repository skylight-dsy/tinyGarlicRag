import { Cascade, EntitySchema } from "@mikro-orm/core";
import { KnowledgeBase } from "src/server/db/entities/knowledgeBase"; // 引用 KnowledgeBase 实体
import { User } from "src/server/db/entities/user"; // 引用 User 实体
import { CURRENT_TIMESTAMP, DATETIME_TYPE } from "src/utils/orm";

export class UnsatisfactoryAnswer {
  id!: number;
  user!: User; // 关联的用户
  question: string; // 不满意的问题
  unsatisfactoryAnswer: string; // 不满意的回答
  knowledgeBase!: KnowledgeBase; // 关联的智能体
  feedbackTime: Date; // 提交反馈的时间
  isProcessed: boolean; // 是否已处理
  originalAnswer?: string; // 原答案
  updatedAnswer?: string; // 修改后的答案

  constructor(init: {
    user: User;
    question: string;
    unsatisfactoryAnswer: string;
    knowledgeBase: KnowledgeBase;
    feedbackTime?: Date;
    isProcessed?: boolean;
    originalAnswer?: string;
    updatedAnswer?: string;
  }) {
    this.user = init.user;
    this.question = init.question;
    this.unsatisfactoryAnswer = init.unsatisfactoryAnswer;
    this.knowledgeBase = init.knowledgeBase;
    this.feedbackTime = init.feedbackTime || new Date(); // 如果未传入则使用当前时间
    this.isProcessed = init.isProcessed ?? false; // 默认为未处理
    this.originalAnswer = init.originalAnswer || ""; // 如果未传入则为空
    this.updatedAnswer = init.updatedAnswer || ""; // 如果未传入则为空
  }
}

export const unsatisfactoryAnswerEntitySchema = new EntitySchema({
  class: UnsatisfactoryAnswer,
  tableName: "unsatisfactory_answer",
  name: "unsatisfactory_answer",
});

unsatisfactoryAnswerEntitySchema.addPrimaryKey("id", Number);
unsatisfactoryAnswerEntitySchema.addManyToOne("user", "User", { nullable: false });
unsatisfactoryAnswerEntitySchema.addProperty("question", String);
unsatisfactoryAnswerEntitySchema.addProperty("unsatisfactoryAnswer", "text"); // 将 unsatisfactoryAnswer 字段的类型改为 text
unsatisfactoryAnswerEntitySchema.addManyToOne("knowledgeBase", "KnowledgeBase",
  {
    nullable: false,
    cascade: [Cascade.PERSIST, Cascade.REMOVE],
  }); // 关联 KnowledgeBase 实体
unsatisfactoryAnswerEntitySchema.addProperty("feedbackTime", Date, {
  columnType: DATETIME_TYPE,
  defaultRaw: CURRENT_TIMESTAMP,
});

// 添加 isProcessed 字段，表示是否已处理，布尔类型，默认值为 false
unsatisfactoryAnswerEntitySchema.addProperty("isProcessed", Boolean, {
  default: false,
});

// 添加 originalAnswer 字段，用于存储原答案
unsatisfactoryAnswerEntitySchema.addProperty("originalAnswer", "text", {
  nullable: true,
});

// 添加 updatedAnswer 字段，用于存储修改后的答案
unsatisfactoryAnswerEntitySchema.addProperty("updatedAnswer", "text", {
  nullable: true,
});
