import { EntitySchema } from "@mikro-orm/core";
import { User } from "src/server/db/entities/user"; // 引用 User 实体
import { CURRENT_TIMESTAMP, DATETIME_TYPE } from "src/utils/orm";

export class SatisfactoryQuestion {
  id!: number;
  user!: User; // 关联的用户
  question: string; // 满意的问题
  satisfactoryAnswer: string; // 满意的回答
  knowledgeBase: string; // 知识库
  feedbackTime: Date; // 提交反馈的时间

  constructor(init: {
    user: User;
    question: string;
    satisfactoryAnswer: string;
    knowledgeBase: string;
    feedbackTime?: Date;
  }) {
    this.user = init.user;
    this.question = init.question;
    this.satisfactoryAnswer = init.satisfactoryAnswer;
    this.knowledgeBase = init.knowledgeBase;
    this.feedbackTime = init.feedbackTime || new Date(); // 如果未传入则使用当前时间
  }
}

export const satisfactoryQuestionEntitySchema = new EntitySchema({
  class: SatisfactoryQuestion,
  tableName: "satisfactory_question",
  name: "satisfactory_question",
});

// 定义主键
satisfactoryQuestionEntitySchema.addPrimaryKey("id", Number);

// 添加与 User 的关联关系
satisfactoryQuestionEntitySchema.addManyToOne("user", "User", { nullable: false });

// 添加问题字段
satisfactoryQuestionEntitySchema.addProperty("question", String);

// 添加满意回答字段，将类型设置为 text
satisfactoryQuestionEntitySchema.addProperty("satisfactoryAnswer", "text");

// 添加知识库字段
satisfactoryQuestionEntitySchema.addProperty("knowledgeBase", String);

// 添加反馈时间字段，设置默认值为当前时间
satisfactoryQuestionEntitySchema.addProperty("feedbackTime", Date, {
  columnType: DATETIME_TYPE,
  defaultRaw: CURRENT_TIMESTAMP,
});
