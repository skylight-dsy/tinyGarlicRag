import { Cascade, EntitySchema } from "@mikro-orm/core";
import { KnowledgeBase } from "src/server/db/entities/knowledgeBase";
import { User } from "src/server/db/entities/user";
import { CURRENT_TIMESTAMP, DATETIME_TYPE } from "src/utils/orm";

export class UnsatisfactoryAnswer {
  id!: number;
  user!: User;
  question: string;
  unsatisfactoryAnswer: string;
  knowledgeBase!: KnowledgeBase;
  feedbackTime: Date;
  isProcessed: boolean;
  originalAnswer?: string;
  updatedAnswer?: string;
  expertAnswer?: string; // 新增专家答案

  constructor(init: {
    user: User;
    question: string;
    unsatisfactoryAnswer: string;
    knowledgeBase: KnowledgeBase;
    feedbackTime?: Date;
    isProcessed?: boolean;
    originalAnswer?: string;
    updatedAnswer?: string;
    expertAnswer?: string; // 新增
  }) {
    this.user = init.user;
    this.question = init.question;
    this.unsatisfactoryAnswer = init.unsatisfactoryAnswer;
    this.knowledgeBase = init.knowledgeBase;
    this.feedbackTime = init.feedbackTime || new Date();
    this.isProcessed = init.isProcessed ?? false;
    this.originalAnswer = init.originalAnswer || "";
    this.updatedAnswer = init.updatedAnswer || "";
    this.expertAnswer = init.expertAnswer || ""; // 新增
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
unsatisfactoryAnswerEntitySchema.addProperty("unsatisfactoryAnswer", "text");
unsatisfactoryAnswerEntitySchema.addManyToOne("knowledgeBase", "KnowledgeBase", {
  nullable: false,
  cascade: [Cascade.PERSIST, Cascade.REMOVE],
});
unsatisfactoryAnswerEntitySchema.addProperty("feedbackTime", Date, {
  columnType: DATETIME_TYPE,
  defaultRaw: CURRENT_TIMESTAMP,
});
unsatisfactoryAnswerEntitySchema.addProperty("isProcessed", Boolean, {
  default: false,
});
unsatisfactoryAnswerEntitySchema.addProperty("originalAnswer", "text", {
  nullable: true,
});
unsatisfactoryAnswerEntitySchema.addProperty("updatedAnswer", "text", {
  nullable: true,
});

// 新增专家答案字段，类型 mediumtext，适合长文本
unsatisfactoryAnswerEntitySchema.addProperty("expertAnswer", "mediumtext", {
  nullable: true,
});





