import { EntitySchema } from "@mikro-orm/core";
import { CURRENT_TIMESTAMP, DATETIME_TYPE } from "src/utils/orm";

// 定义 ConversationList 类，用于表示对话列表实体
export class ConversationList {
  id!: number; // 对话的唯一标识符
  knowledgeBaseId: number | undefined; // 关联到智能体的外键
  conversationName!: string; // 对话的名称
  userId!: number; // 关联到创建用户的外键
  createTime?: Date; // 对话的创建时间，自动设置为当前时间
  updateTime?: Date; // 对话的更新时间
  remoteConversationId?: string; // 远程返回的对话 ID
  apiKey?: string; // 记录远程后端返回的 API Key
  dialogID?: string; // 字段 dialogID，用于表示对话的唯一标识符
  isDirectModelConversation!: boolean; // 用于标记是否是直接与大模型对话
  llmId?: string; // 用于标记大模型的 ID，可选字段
  isFavorite: boolean; // 用于标记对话是否被用户收藏

  // 构造函数，用于初始化对话列表实例
  constructor(init: {
    knowledgeBaseId: number | undefined;
    conversationName: string;
    userId: number;
    createTime?: Date;
    updateTime?: Date;
    remoteConversationId?: string;
    apiKey?: string;
    dialogID?: string;
    isDirectModelConversation: boolean;
    llmId?: string;
    isFavorite?: boolean;
  }) {
    this.knowledgeBaseId = init.knowledgeBaseId;
    this.conversationName = init.conversationName;
    this.userId = init.userId;
    this.createTime = init.createTime || new Date();
    this.updateTime = init.updateTime || new Date();
    this.remoteConversationId = init.remoteConversationId;
    this.apiKey = init.apiKey;
    this.dialogID = init.dialogID;
    this.isDirectModelConversation = init.isDirectModelConversation;
    this.llmId = init.llmId;
    this.isFavorite = init.isFavorite || false; // 默认值为 false
  }
}

// 使用 EntitySchema 创建 ConversationList 实体模式
export const conversationListEntitySchema = new EntitySchema({
  class: ConversationList,
  name: "conversation_list",
  tableName: "conversation_list",
});

// 添加主键字段 id，并设置类型为 Number
conversationListEntitySchema.addPrimaryKey("id", Number);

// 添加 knowledgeBaseId 字段，用于存储关联的智能体ID，类型为 Number
conversationListEntitySchema.addProperty("knowledgeBaseId", Number,{ nullable: true });

// 添加 conversationName 字段，用于存储对话名称，类型为 String
conversationListEntitySchema.addProperty("conversationName", String);

// 添加 userId 字段，用于存储创建者的用户ID，类型为 Number
conversationListEntitySchema.addProperty("userId", Number);

// 添加 createTime 字段，类型为 Date，默认值为当前时间，使用 DATETIME_TYPE 格式
conversationListEntitySchema.addProperty("createTime", Date, {
  columnType: DATETIME_TYPE,
  defaultRaw: CURRENT_TIMESTAMP,
});

// 添加 updateTime 字段，类型为 Date，默认值为当前时间，使用 DATETIME_TYPE 格式
conversationListEntitySchema.addProperty("updateTime", Date, {
  columnType: DATETIME_TYPE,
  defaultRaw: CURRENT_TIMESTAMP,
});

// 添加 remoteConversationId 字段，用于存储远程返回的对话ID，类型为 String
conversationListEntitySchema.addProperty("remoteConversationId", String);

// 添加 apiKey 字段，用于存储远程返回的 API Key，类型为 String
conversationListEntitySchema.addProperty("apiKey", String, {
  nullable: true, // 可为空
});

// 字段 dialogID，用于存储对话的唯一标识符
conversationListEntitySchema.addProperty("dialogID", String, { nullable: true });

// 添加 isDirectModelConversation 字段，用于标记是否是直接与大模型对话，类型为 Boolean
conversationListEntitySchema.addProperty("isDirectModelConversation", Boolean, {
  default: false, // 默认值为 false
  nullable: false, // 不可为空
});

// 添加 llmId 字段，用于标记大模型的 ID，类型为 String
conversationListEntitySchema.addProperty("llmId", String, {
  nullable: true, // 可为空
});

// 添加 isFavorite 字段，用于标记对话是否被用户收藏
conversationListEntitySchema.addProperty("isFavorite", Boolean, {
  default: false, // 默认值为 false
  nullable: false, // 不可为空
});


