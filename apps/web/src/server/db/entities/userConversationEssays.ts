import { Cascade,EntitySchema } from "@mikro-orm/core";
import { CURRENT_TIMESTAMP, DATETIME_TYPE } from "src/utils/orm";

import { UserConversations } from "./userConversations";

export class UserConversationEssay {
  id!: number;
  conversation!: UserConversations; // 关联到 user_conversations
  essay!: string; // 长文本作文
  createTime?: Date;

  constructor(init: {
    conversation: UserConversations;
    essay: string;
    createTime?: Date;
  }) {
    this.conversation = init.conversation;
    this.essay = init.essay;
    this.createTime = init.createTime || new Date();
  }
}

export const userConversationEssayEntitySchema = new EntitySchema<UserConversationEssay>({
  class: UserConversationEssay,
  tableName: "user_conversation_essays",
  name: "user_conversation_essays",
  indexes: [
    {
      properties: ["conversation"],
      name: "conversation_id_idx",
    },
    {
      properties: ["createTime"],
      name: "create_time_idx",
    },
  ],
});

// 主键
userConversationEssayEntitySchema.addPrimaryKey("id", Number);

// 关联 user_conversations 表（ManyToOne）
userConversationEssayEntitySchema.addManyToOne("conversation", "UserConversations", {
  fieldName: "conversation_id",
  nullable: false,
  cascade: [Cascade.PERSIST, Cascade.REMOVE],
});

// 作文文本字段
userConversationEssayEntitySchema.addProperty("essay", "text");

// 创建时间
userConversationEssayEntitySchema.addProperty("createTime", Date, {
  columnType: DATETIME_TYPE,
  defaultRaw: CURRENT_TIMESTAMP,
});
