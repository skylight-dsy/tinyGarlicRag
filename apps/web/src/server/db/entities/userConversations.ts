import { EntitySchema } from "@mikro-orm/core";
import { User } from "src/server/db/entities/user";
import { CURRENT_TIMESTAMP, DATETIME_TYPE } from "src/utils/orm";

export class UserConversation {
  id!: number;
  user!: User; // 关联用户表
  knowledgeBaseID!: number; // 添加知识库ID，且不可为空
  knowledgeBaseName: string;
  question: string;
  answer: string;
  createTime?: Date;

  constructor(init: {
    user: User;
    knowledgeBaseID: number; // 必须传递 knowledgeBaseID
    knowledgeBaseName: string;
    question: string;
    answer: string;
    createTime?: Date;
  }) {
    this.user = init.user;
    this.knowledgeBaseID = init.knowledgeBaseID;
    this.knowledgeBaseName = init.knowledgeBaseName;
    this.question = init.question;
    this.answer = init.answer;
    this.createTime = init.createTime || new Date();
  }
}

export const conversationEntitySchema = new EntitySchema<UserConversation>({
  class: UserConversation,
  tableName: "user_conversations",
  name: "user_conversations",
});

conversationEntitySchema.addPrimaryKey("id", Number);

// 正确传递 options 参数，指定 `user` 字段作为外键，且外键不能为空
conversationEntitySchema.addManyToOne("user", "User", {
  fieldName: "user_id", // 数据库中该字段的名称
  nullable: false, // 表示外键不能为空
});

// 添加 `knowledgeBaseID` 字段，且不能为空
conversationEntitySchema.addProperty("knowledgeBaseID", Number, {
  nullable: false, // 不可为空
});

// 其他字段的定义
conversationEntitySchema.addProperty("knowledgeBaseName", String);
conversationEntitySchema.addProperty("question", String);

// 将 answer 字段类型修改为 text
conversationEntitySchema.addProperty("answer", "text");

conversationEntitySchema.addProperty("createTime", Date, {
  columnType: DATETIME_TYPE,
  defaultRaw: CURRENT_TIMESTAMP,
});
