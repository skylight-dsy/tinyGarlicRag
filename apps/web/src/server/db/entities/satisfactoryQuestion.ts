import { Cascade, EntitySchema } from "@mikro-orm/core";
import { KnowledgeBase } from "src/server/db/entities/knowledgeBase";
import { User } from "src/server/db/entities/user";
import { CURRENT_TIMESTAMP, DATETIME_TYPE } from "src/utils/orm";

// 实体类定义
export class SatisfactoryQuestion {
  id!: number;
  user!: User;
  question!: string;
  satisfactoryAnswer!: string;
  knowledgeBase!: KnowledgeBase;
  feedbackTime: Date;
  isProcessed: boolean;
  expertAnswer?: string; // 新增专家答案字段

  constructor(init: {
    user: User;
    question: string;
    satisfactoryAnswer: string;
    knowledgeBase: KnowledgeBase;
    feedbackTime?: Date;
    isProcessed?: boolean;
    expertAnswer?: string; // 新增
  }) {
    this.user = init.user;
    this.question = init.question;
    this.satisfactoryAnswer = init.satisfactoryAnswer;
    this.knowledgeBase = init.knowledgeBase;
    this.feedbackTime = init.feedbackTime || new Date();
    this.isProcessed = init.isProcessed ?? false;
    this.expertAnswer = init.expertAnswer || ""; // 新增
  }
}

// schema 定义
export const satisfactoryQuestionEntitySchema = new EntitySchema({
  class: SatisfactoryQuestion,
  tableName: "satisfactory_question",
  name: "satisfactory_question",
});

satisfactoryQuestionEntitySchema.addPrimaryKey("id", Number);
satisfactoryQuestionEntitySchema.addManyToOne("user", "User", { nullable: false });

// 问题字段，longtext
satisfactoryQuestionEntitySchema.addProperty("question", "longtext", {
  columnType: "longtext",
});

// 满意回答字段，longtext
satisfactoryQuestionEntitySchema.addProperty("satisfactoryAnswer", "longtext", {
  columnType: "longtext",
});

// 新增专家答案字段，mediumtext
satisfactoryQuestionEntitySchema.addProperty("expertAnswer", "mediumtext", {
  columnType: "mediumtext",
  nullable: true,
});

satisfactoryQuestionEntitySchema.addManyToOne("knowledgeBase", "KnowledgeBase", {
  nullable: false,
  cascade: [Cascade.PERSIST, Cascade.REMOVE],
});

satisfactoryQuestionEntitySchema.addProperty("feedbackTime", Date, {
  columnType: DATETIME_TYPE,
  defaultRaw: CURRENT_TIMESTAMP,
});

satisfactoryQuestionEntitySchema.addProperty("isProcessed", Boolean, {
  default: false,
});
