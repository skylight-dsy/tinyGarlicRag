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

  useRaptor?: boolean; // 是否使用 RAPTOR
  prompt?: string; // RAPTOR 提示词
  maxToken?: number; // 最大 token 数
  threshold?: number; // 阈值
  maxCluster?: number; // 最大聚类数
  randomSeed?: number; // 随机种子
  parserId?: string; // 解析方法

  permission?: string; // 权限字段，"team" 或 "me"
  embedModel?: string; // 嵌入模型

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
    // 新增字段
    useRaptor?: boolean;
    prompt?: string;
    maxToken?: number;
    threshold?: number;
    maxCluster?: number;
    randomSeed?: number;
    parserId?: string;
    permission?: string; // 权限字段，"team" 或 "me"
    embedModel?: string; // 嵌入模型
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

    // Raptor字段
    this.useRaptor = init.useRaptor || true;
    this.prompt =
      init.prompt ||
      "请清洗以下段落，主要关注错别字，有乱码的内容。千万要小心数字不要篡改，不要编造，保留原有意思。 段落如下：\n      {cluster_content}\n以上就是你需要清洗的内容，直接输出清洗后的文字";
    this.maxToken = init.maxToken || 2000;
    this.threshold = init.threshold || 0.1;
    this.maxCluster = init.maxCluster || 64;
    this.randomSeed = init.randomSeed || 0;
    this.parserId = init.parserId || "book";

    this.permission = init.permission || "team";
    this.embedModel = init.embedModel || "BAAI/bge-large-zh-v1.5";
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
knowledgeBaseLLMEntitySchema.addProperty("quote", Boolean, { nullable: true });
knowledgeBaseLLMEntitySchema.addProperty("selfRag", Boolean, { nullable: true });
knowledgeBaseLLMEntitySchema.addProperty("systemPrompt", String, { nullable: true , columnType: "text" });
knowledgeBaseLLMEntitySchema.addProperty("prologue", String, { nullable: true });
knowledgeBaseLLMEntitySchema.addProperty("emptyResponse", String, { nullable: true });
knowledgeBaseLLMEntitySchema.addProperty("parameters", "json", { nullable: true });

// 搜索设置字段
knowledgeBaseLLMEntitySchema.addProperty("topN", Number, {
  nullable: true,
  columnType: "float",
});
knowledgeBaseLLMEntitySchema.addProperty("topK", Number, {
  nullable: true,
  columnType: "float",
});
knowledgeBaseLLMEntitySchema.addProperty("similarityThreshold", Number, {
  nullable: true,
  columnType: "float",
});
knowledgeBaseLLMEntitySchema.addProperty("vectorSimilarityWeight", Number, {
  nullable: true,
  columnType: "float",
});

knowledgeBaseLLMEntitySchema.addProperty("useRaptor", Boolean, { nullable: true });
knowledgeBaseLLMEntitySchema.addProperty("prompt", String, { nullable: true, columnType: "text" });
knowledgeBaseLLMEntitySchema.addProperty("maxToken", Number, { nullable: true, columnType: "float" });
knowledgeBaseLLMEntitySchema.addProperty("threshold", Number, { nullable: true, columnType: "float" });
knowledgeBaseLLMEntitySchema.addProperty("maxCluster", Number, { nullable: true });
knowledgeBaseLLMEntitySchema.addProperty("randomSeed", Number, { nullable: true });
knowledgeBaseLLMEntitySchema.addProperty("parserId", String, { nullable: true });

// 添加一对一关系到 KnowledgeBase 实体
knowledgeBaseLLMEntitySchema.addOneToOne("knowledgeBase", "KnowledgeBase", {
  nullable: false, // 不允许为空
  cascade: [Cascade.PERSIST, Cascade.REMOVE], // 级联操作，支持删除
  orphanRemoval: true, // 删除孤立的关联记录
  unique: true, // 确保唯一性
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

// 添加 permission 字段
knowledgeBaseLLMEntitySchema.addProperty("permission", String, {
  nullable: true,
  default: "team", // 默认值
});

// 添加 embedModel 字段
knowledgeBaseLLMEntitySchema.addProperty("embedModel", String, {
  nullable: true,
  default: "BAAI/bge-large-zh-v1.5", // 默认嵌入模型
});
