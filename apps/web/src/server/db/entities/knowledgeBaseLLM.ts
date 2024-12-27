import { Cascade, EntitySchema } from "@mikro-orm/core";
import { CURRENT_TIMESTAMP, DATETIME_TYPE } from "src/utils/orm";

import { KnowledgeBase } from "./knowledgeBase";

// 定义 KnowledgeBaseLLM 类
export class KnowledgeBaseLLM {
  id!: number; // 唯一标识符
  llmId: string;
  llmSetting: {
    temperature: number;
    top_p: number;
    presence_penalty: number;
    frequency_penalty: number;
    max_tokens: number;
  }; // LLM 配置设置

  knowledgeBase!: KnowledgeBase; // 关联到 KnowledgeBase 实体

  createTime?: Date; // 记录创建时间
  updateTime?: Date; // 记录更新时间

  // 构造函数，初始化 LLM 设置
  constructor(init: {
    llmId?: string;
    llmSetting?: {
      temperature?: number;
      top_p?: number;
      presence_penalty?: number;
      frequency_penalty?: number;
      max_tokens?: number;
    };
    knowledgeBase: KnowledgeBase; // 直接传入 KnowledgeBase 实体
    createTime?: Date;
    updateTime?: Date;
  }) {
    this.llmId = init.llmId || "Qwen2.5-72B-Instruct"; // 默认值 "Qwen2.5-72B-Instruct"
    this.llmSetting = {
      temperature: init.llmSetting?.temperature || 0.1,
      top_p: init.llmSetting?.top_p || 0.3,
      presence_penalty: init.llmSetting?.presence_penalty || 0.4,
      frequency_penalty: init.llmSetting?.frequency_penalty || 0.7,
      max_tokens: init.llmSetting?.max_tokens || 15000, // 默认最大 token 为 15000
    };
    this.knowledgeBase = init.knowledgeBase;
    this.createTime = init.createTime || new Date();
    this.updateTime = init.updateTime || new Date();
  }
}

// 使用 EntitySchema 创建 KnowledgeBaseLLM 实体模式
export const knowledgeBaseLLMEntitySchema = new EntitySchema({
  class: KnowledgeBaseLLM,
  tableName: "knowledge_base_llm", // 数据库表名
  name: "KnowledgeBaseLLM", // 实体名称
});

// 添加主键字段 id
knowledgeBaseLLMEntitySchema.addPrimaryKey("id", Number);

// 添加 llmId 字段，类型为 String
knowledgeBaseLLMEntitySchema.addProperty("llmId", String, {
  default: "Qwen2.5-72B-Instruct", // 默认值为 Qwen2.5-72B-Instruct
});

// 使用 `json` 类型来存储 `llmSetting` 配置
knowledgeBaseLLMEntitySchema.addProperty("llmSetting", "json", {
  nullable: true, // 允许为空
});

// 添加一对一关系到 KnowledgeBase 实体
knowledgeBaseLLMEntitySchema.addOneToOne("knowledgeBase", "KnowledgeBase", {
  nullable: false, // 不允许为空
  cascade: [Cascade.PERSIST], // 级联持久化
  unique: true, // 唯一约束，确保每个 KnowledgeBase 只能有一个对应的 KnowledgeBaseLLM
});

// 添加 createTime 字段，类型为 Date，默认值为当前时间
knowledgeBaseLLMEntitySchema.addProperty("createTime", Date, {
  columnType: DATETIME_TYPE,
  defaultRaw: CURRENT_TIMESTAMP, // 默认当前时间
});

// 添加 updateTime 字段，类型为 Date，默认值为当前时间，更新时间时自动更新
knowledgeBaseLLMEntitySchema.addProperty("updateTime", Date, {
  columnType: DATETIME_TYPE,
  defaultRaw: CURRENT_TIMESTAMP, // 默认当前时间
  onUpdate: () => new Date(), // 每次更新时自动更新为当前时间
});
