import { EntitySchema } from "@mikro-orm/core";
import { CURRENT_TIMESTAMP, DATETIME_TYPE } from "src/utils/orm";

import { User } from "./user";

export class UserQuestion {
  id!: number;
  user!: User; // 关联的用户，假设用户表的类为 User
  question: string;
  systemAnswer: string;
  questionTime: Date;

  constructor(init: {
    user: User;
    question: string;
    systemAnswer: string;
    questionTime?: Date;
  }) {
    this.user = init.user;
    this.question = init.question;
    this.systemAnswer = init.systemAnswer;
    this.questionTime = init.questionTime || new Date(); // 如果未传入则使用当前时间
  }
}

export const userQuestionEntitySchema = new EntitySchema({
  class: UserQuestion,
  name:"user_question",
  tableName: "user_question",
});

userQuestionEntitySchema.addPrimaryKey("id", Number);
// 表示此字段在数据库中不可为空
userQuestionEntitySchema.addManyToOne("user", "User", { nullable: false });
userQuestionEntitySchema.addProperty("question", String);
userQuestionEntitySchema.addProperty("systemAnswer", String);
userQuestionEntitySchema.addProperty("questionTime", Date, {
  columnType: DATETIME_TYPE,
  defaultRaw: CURRENT_TIMESTAMP,
});
