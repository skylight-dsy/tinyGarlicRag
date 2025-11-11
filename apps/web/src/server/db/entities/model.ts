import { Cascade, EntitySchema } from "@mikro-orm/core";
import { CURRENT_TIMESTAMP, DATETIME_TYPE } from "src/utils/orm";

import { ModelSupply } from "./modelSupply";

export class Model {
  id!: number;
  modelName: string;
  maxContext: number;
  coverImage?: string;
  desc?: string;
  permissionLLM: boolean;
  permissionAgent: boolean;
  permissionReport: boolean;
  apiKey: string;
  apiUrl: string;
  tokenUsage: number;
  createTime?: Date;
  modelSupply!: ModelSupply;

  constructor(init: {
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
    createTime?: Date;
    modelSupply: ModelSupply;
  }) {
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
    this.createTime = init.createTime;
    this.modelSupply = init.modelSupply;
  }
}

export const modelEntitySchema = new EntitySchema({
  class: Model,
  tableName: "model",
  name: "Model",
});

modelEntitySchema.addPrimaryKey("id", Number);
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
modelEntitySchema.addProperty("createTime", Date, {
  columnType: DATETIME_TYPE,
  defaultRaw: CURRENT_TIMESTAMP,
});
modelEntitySchema.addManyToOne("modelSupply", "ModelSupply", {
  nullable: false,
  cascade: [Cascade.PERSIST],
});
