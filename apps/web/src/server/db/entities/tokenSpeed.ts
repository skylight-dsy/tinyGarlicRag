import { EntitySchema } from "@mikro-orm/core";
import { CURRENT_TIMESTAMP, DATETIME_TYPE } from "src/utils/orm";

// TokenSpeed 实体定义
export class TokenSpeed {
  id!: number; // 主键
  knowledgeBaseId?: number; // 可为空
  conversationCreateTime: Date;
  tokenGenerationSpeed: number;

  constructor(init: {
    knowledgeBaseId?: number; // 可选
    conversationCreateTime?: Date;
    tokenGenerationSpeed: number;
  }) {
    this.knowledgeBaseId = init.knowledgeBaseId;
    this.conversationCreateTime = init.conversationCreateTime || new Date();
    this.tokenGenerationSpeed = init.tokenGenerationSpeed;
  }
}

// EntitySchema 定义
export const tokenSpeedEntitySchema = new EntitySchema({
  class: TokenSpeed,
  name: "token_speed",
  tableName: "token_speed",
});

// 主键
tokenSpeedEntitySchema.addPrimaryKey("id", Number);

// knowledgeBaseId 可为空
tokenSpeedEntitySchema.addProperty("knowledgeBaseId", Number, { nullable: true });

// 对话创建时间
tokenSpeedEntitySchema.addProperty("conversationCreateTime", Date, {
  columnType: DATETIME_TYPE,
  defaultRaw: CURRENT_TIMESTAMP,
});

// token生成速度
tokenSpeedEntitySchema.addProperty("tokenGenerationSpeed", Number);
