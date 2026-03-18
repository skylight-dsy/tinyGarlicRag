import { EntitySchema } from "@mikro-orm/core";
import { CURRENT_TIMESTAMP, DATETIME_TYPE } from "src/utils/orm";

import { Model } from "./model";

export class ModelUsageLog {
  id!: number;
  model!: Model;
  date: Date;
  tokenUsage: number;
  inputTokens: number;
  outputTokens: number;
  invokeTimes: number;
  createTime?: Date;

  constructor(init: {
    model: Model;
    date: Date;
    tokenUsage?: number;
    inputTokens?: number;
    outputTokens?: number;
    invokeTimes?: number;
    createTime?: Date;
  }) {
    this.model = init.model;
    this.date = init.date;
    this.tokenUsage = init.tokenUsage || 0;
    this.inputTokens = init.inputTokens || 0;
    this.outputTokens = init.outputTokens || 0;
    this.invokeTimes = init.invokeTimes || 0;
    this.createTime = init.createTime;
  }
}

export const modelUsageLogEntitySchema = new EntitySchema({
  class: ModelUsageLog,
  tableName: "model_usage_log",
  name: "ModelUsageLog",
});

modelUsageLogEntitySchema.addPrimaryKey("id", Number);
modelUsageLogEntitySchema.addManyToOne("model", "Model", { nullable: false });
modelUsageLogEntitySchema.addProperty("date", Date, { columnType: "date" });
modelUsageLogEntitySchema.addProperty("tokenUsage", Number, { default: 0 });
modelUsageLogEntitySchema.addProperty("inputTokens", Number, { default: 0 });
modelUsageLogEntitySchema.addProperty("outputTokens", Number, { default: 0 });
modelUsageLogEntitySchema.addProperty("invokeTimes", Number, { default: 0 });
modelUsageLogEntitySchema.addProperty("createTime", Date, {
  columnType: DATETIME_TYPE,
  defaultRaw: CURRENT_TIMESTAMP,
});

// 添加唯一索引：每个模型每天只有一条记录
modelUsageLogEntitySchema.addIndex({
  properties: ["model", "date"],
  name: "unique_model_date",
  type: "unique",
});
