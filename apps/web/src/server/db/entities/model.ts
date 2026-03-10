import { Cascade, EntitySchema } from "@mikro-orm/core";
import { CURRENT_TIMESTAMP, DATETIME_TYPE } from "src/utils/orm";

import { ModelSupply } from "./modelSupply";
import { User } from "./user";

export class Model {
  id!: number;
  name: string; // 别名，用于显示，不超过10个字符
  modelName: string; // 真实模型名，用于验证和调用
  maxContext: number;
  coverImage?: string;
  desc?: string;
  permissionLLM: boolean;
  permissionAgent: boolean;
  permissionReport: boolean;
  apiKey: string;
  apiUrl: string;
  tokenUsage: number;
  invokeTimes: number;
  activate: boolean;
  isDeleted: boolean;
  healthCheckInterval: number | null;
  lastHealthCheck: Date | null;
  healthStatus: string;
  createTime?: Date;
  modelSupply!: ModelSupply;
  user!: User;

  constructor(init: {
    name: string;
    modelName: string;
    maxContext: number;
    coverImage?: string;
    desc?: string;
    permissionLLM: boolean;
    permissionAgent: boolean;
    permissionReport: boolean;
    apiKey: string;
    apiUrl: string;
    tokenUsage?: number;
    invokeTimes?: number;
    activate?: boolean;
    isDeleted?: boolean;
    healthCheckInterval?: number | null;
    lastHealthCheck?: Date | null;
    healthStatus?: string;
    createTime?: Date;
    modelSupply: ModelSupply;
    user: User;
  }) {
    this.name = init.name;
    this.modelName = init.modelName;
    this.maxContext = init.maxContext;
    this.coverImage = init.coverImage;
    this.desc = init.desc;
    this.permissionLLM = init.permissionLLM;
    this.permissionAgent = init.permissionAgent;
    this.permissionReport = init.permissionReport;
    this.apiKey = init.apiKey;
    this.apiUrl = init.apiUrl;
    this.tokenUsage = init.tokenUsage || 0;
    this.invokeTimes = init.invokeTimes || 0;
    this.activate = init.activate ?? true;
    this.isDeleted = init.isDeleted ?? false;
    this.healthCheckInterval = init.healthCheckInterval ?? 60;
    this.lastHealthCheck = init.lastHealthCheck ?? null;
    this.healthStatus = init.healthStatus ?? "unknown";
    this.createTime = init.createTime;
    this.modelSupply = init.modelSupply;
    this.user = init.user;
  }
}

export const modelEntitySchema = new EntitySchema({
  class: Model,
  tableName: "model",
  name: "Model",
});

modelEntitySchema.addPrimaryKey("id", Number);
modelEntitySchema.addProperty("name", String, { length: 50 });
modelEntitySchema.addProperty("modelName", String);
modelEntitySchema.addProperty("maxContext", Number);
modelEntitySchema.addProperty("coverImage", "longtext", { nullable: true, columnType: "longtext" });
modelEntitySchema.addProperty("desc", String, { nullable: true, length: 200 });
modelEntitySchema.addProperty("permissionLLM", Boolean);
modelEntitySchema.addProperty("permissionAgent", Boolean);
modelEntitySchema.addProperty("permissionReport", Boolean);
modelEntitySchema.addProperty("apiKey", String);
modelEntitySchema.addProperty("apiUrl", String);
modelEntitySchema.addProperty("tokenUsage", Number, { default: 0, nullable: true });
modelEntitySchema.addProperty("invokeTimes", Number, { default: 0, nullable: true });
modelEntitySchema.addProperty("activate", Boolean, { default: true });
modelEntitySchema.addProperty("isDeleted", Boolean, { default: false });
modelEntitySchema.addProperty("healthCheckInterval", Number, { nullable: true, default: 60 });
modelEntitySchema.addProperty("lastHealthCheck", Date, { nullable: true, columnType: DATETIME_TYPE });
modelEntitySchema.addProperty("healthStatus", String, { default: "unknown", length: 20 });
modelEntitySchema.addProperty("createTime", Date, {
  columnType: DATETIME_TYPE,
  defaultRaw: CURRENT_TIMESTAMP,
});
modelEntitySchema.addManyToOne("modelSupply", "ModelSupply", {
  nullable: false,
  cascade: [Cascade.PERSIST],
});
modelEntitySchema.addManyToOne("user", "User", {
  nullable: false,
  cascade: [Cascade.PERSIST],
});
