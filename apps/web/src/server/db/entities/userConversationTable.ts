import { Cascade, EntitySchema } from "@mikro-orm/core";
import { CURRENT_TIMESTAMP, DATETIME_TYPE } from "src/utils/orm";

import { KnowledgeBase } from "./knowledgeBase";
import { User } from "./user";

// 定义用户对话记录实体
export class UserConversationTable {
  id!: number;

  // 关联到 KnowledgeBase 实体
  knowledgeBase!: KnowledgeBase;

  // 关联到 User 实体
  user!: User;

  // 对话记录ID
  conversationId!: string;

  // 对话记录名称
  conversationName!: string;

  // 记录创建时间
  createTime?: Date;

  constructor(init: {
    knowledgeBase: KnowledgeBase;
    user: User;
    conversationId: string;
    conversationName: string;
    createTime?: Date;
  }) {
    this.knowledgeBase = init.knowledgeBase;
    this.user = init.user;
    this.conversationId = init.conversationId;
    this.conversationName = init.conversationName;
    this.createTime = init.createTime || new Date();
  }
}

// UserConversation 实体的 EntitySchema
export const userConversationTableEntitySchema = new EntitySchema({
  class: UserConversationTable,
  tableName: "user_conversation",
  name: "UserConversation",
});

// 添加主键
userConversationTableEntitySchema.addPrimaryKey("id", Number);

// 添加多对一关系到 KnowledgeBase
userConversationTableEntitySchema.addManyToOne("knowledgeBase", "KnowledgeBase", {
  nullable: false,
  cascade: [Cascade.PERSIST, Cascade.REMOVE],
  fieldName: "knowledge_base_id",
});

// 添加多对一关系到 User
userConversationTableEntitySchema.addManyToOne("user", "User", {
  nullable: false,
  cascade: [Cascade.PERSIST, Cascade.REMOVE],
  fieldName: "user_id",
});

// 添加 conversationId 字段
userConversationTableEntitySchema.addProperty("conversationId", String);

// 添加 conversationName 字段
userConversationTableEntitySchema.addProperty("conversationName", String);

// 添加 createTime 字段，默认值为当前时间
userConversationTableEntitySchema.addProperty("createTime", Date, {
  columnType: DATETIME_TYPE,
  defaultRaw: CURRENT_TIMESTAMP,
});
