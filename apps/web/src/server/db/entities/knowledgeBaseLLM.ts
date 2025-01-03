import { Cascade, EntitySchema } from "@mikro-orm/core";
import { CURRENT_TIMESTAMP, DATETIME_TYPE } from "src/utils/orm";

import { KnowledgeBase } from "./knowledgeBase";

// 定义 KnowledgeBaseLLM 类
export class KnowledgeBaseLLM {
  id!: number; // 唯一标识符
  llmId: string; // LLM 配置的名称
  llmSetting: {
    temperature: number;
    top_p: number;
    presence_penalty: number;
    frequency_penalty: number;
    max_tokens: number;
  }; // LLM 配置设置

  // 提示设置相关字段
  quote?: boolean; // 是否返回引用
  selfRag?: boolean; // 是否使用 Self-RAG
  systemPrompt?: string; // 系统提示
  prologue?: string; // 对话开始提示
  emptyResponse?: string; // 空响应内容
  parameters?: { key: string; optional: boolean }[]; // 参数设置

  // 搜索设置相关字段
  topN?: number; // 返回最相关的项数
  topK?: number; // 考虑的候选项目数
  similarityThreshold?: number; // 相似度阈值
  vectorSimilarityWeight?: number; // 矢量相似性权重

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
    // 提示设置
    quote?: boolean;
    selfRag?: boolean;
    systemPrompt?: string;
    prologue?: string;
    emptyResponse?: string;
    parameters?: { key: string; optional: boolean }[];
    // 搜索设置
    topN?: number;
    topK?: number;
    similarityThreshold?: number;
    vectorSimilarityWeight?: number;
  }) {
    this.llmId = init.llmId || "gpt-4o"; // 默认值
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

    // 提示设置
    this.quote = init.quote;
    this.selfRag = init.selfRag;
    this.systemPrompt = init.systemPrompt;
    this.prologue = init.prologue;
    this.emptyResponse = init.emptyResponse;
    this.parameters = init.parameters;

    // 搜索设置
    this.topN = init.topN;
    this.topK = init.topK;
    this.similarityThreshold = init.similarityThreshold;
    this.vectorSimilarityWeight = init.vectorSimilarityWeight;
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
  default: "gpt-4o", // 默认值为 "gpt-4o"
});

// 使用 `json` 类型来存储 `llmSetting` 配置
knowledgeBaseLLMEntitySchema.addProperty("llmSetting", "json", {
  nullable: true, // 允许为空
});

// 提示设置字段
knowledgeBaseLLMEntitySchema.addProperty("quote", Boolean, {
  nullable: true,
});

knowledgeBaseLLMEntitySchema.addProperty("selfRag", Boolean, {
  nullable: true,
});

knowledgeBaseLLMEntitySchema.addProperty("systemPrompt", String, {
  nullable: true,
});

knowledgeBaseLLMEntitySchema.addProperty("prologue", String, {
  nullable: true,
});

knowledgeBaseLLMEntitySchema.addProperty("emptyResponse", String, {
  nullable: true,
});

knowledgeBaseLLMEntitySchema.addProperty("parameters", "json", {
  nullable: true,
});

// 搜索设置字段
knowledgeBaseLLMEntitySchema.addProperty("topN", Number, {
  nullable: true,
});

knowledgeBaseLLMEntitySchema.addProperty("topK", Number, {
  nullable: true,
});

knowledgeBaseLLMEntitySchema.addProperty("similarityThreshold", Number, {
  nullable: true,
});

knowledgeBaseLLMEntitySchema.addProperty("vectorSimilarityWeight", Number, {
  nullable: true,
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
