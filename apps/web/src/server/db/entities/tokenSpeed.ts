import { EntitySchema } from "@mikro-orm/core";
import { CURRENT_TIMESTAMP, DATETIME_TYPE } from "src/utils/orm";

// 定义 TokenSpeed 类，用于表示 Token 生成速度实体
export class TokenSpeed {
  id!: number; // TokenSpeed 的唯一标识符
  knowledgeBaseId: number; // 关联到智能体的外键
  conversationCreateTime: Date; // 对话创建时间
  tokenGenerationSpeed: number; // Token 生成速度，以每秒生成的 token 数量为单位

  // 构造函数，用于初始化 TokenSpeed 实例
  constructor(init: {
    knowledgeBaseId: number;
    conversationCreateTime?: Date;
    tokenGenerationSpeed: number;
  }) {
    this.knowledgeBaseId = init.knowledgeBaseId;
    this.conversationCreateTime = init.conversationCreateTime || new Date();
    this.tokenGenerationSpeed = init.tokenGenerationSpeed;
  }
}

// 使用 EntitySchema 创建 TokenSpeed 实体模式
export const tokenSpeedEntitySchema = new EntitySchema({
  class: TokenSpeed,
  name: "token_speed",
  tableName: "token_speed",
});

// 添加主键字段 id，并设置类型为 Number
tokenSpeedEntitySchema.addPrimaryKey("id", Number);

// 添加 knowledgeBaseId 字段，类型为 Number，用于存储关联的智能体 ID
tokenSpeedEntitySchema.addProperty("knowledgeBaseId", Number);

// 添加 conversationCreateTime 字段，类型为 Date，默认值为当前时间，使用 DATETIME_TYPE 格式
tokenSpeedEntitySchema.addProperty("conversationCreateTime", Date, {
  columnType: DATETIME_TYPE,
  defaultRaw: CURRENT_TIMESTAMP,
});

// 添加 tokenGenerationSpeed 字段，类型为 Number，用于存储 Token 生成速度
tokenSpeedEntitySchema.addProperty("tokenGenerationSpeed", Number);
