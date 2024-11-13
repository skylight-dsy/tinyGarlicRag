import { EntitySchema } from "@mikro-orm/core";
import { User } from "src/server/db/entities/user"; // 引用 User 实体
import { CURRENT_TIMESTAMP, DATETIME_TYPE } from "src/utils/orm";

export class UnsatisfactoryAnswer {
  id!: number;
  user!: User; // 关联的用户
  question: string; // 不满意的问题
  unsatisfactoryAnswer: string; // 不满意的回答
  knowledgeBase: string; // 知识库
  feedbackTime: Date; // 提交反馈的时间
  isProcessed: boolean; // 是否已处理

  constructor(init: {
    user: User;
    question: string;
    unsatisfactoryAnswer: string;
    knowledgeBase: string;
    feedbackTime?: Date;
    isProcessed?: boolean;
  }) {
    this.user = init.user;
    this.question = init.question;
    this.unsatisfactoryAnswer = init.unsatisfactoryAnswer;
    this.knowledgeBase = init.knowledgeBase;
    this.feedbackTime = init.feedbackTime || new Date(); // 如果未传入则使用当前时间
    this.isProcessed = init.isProcessed ?? false; // 默认为未处理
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
unsatisfactoryAnswerEntitySchema.addProperty("knowledgeBase", String);
unsatisfactoryAnswerEntitySchema.addProperty("feedbackTime", Date, {
  columnType: DATETIME_TYPE,
  defaultRaw: CURRENT_TIMESTAMP,
});

// 添加 isProcessed 字段，表示是否已处理，布尔类型，默认值为 false
unsatisfactoryAnswerEntitySchema.addProperty("isProcessed", Boolean, {
  default: false,
});
