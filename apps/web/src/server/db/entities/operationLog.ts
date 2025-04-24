import { EntitySchema } from "@mikro-orm/core";
import { User } from "src/server/db/entities/user"; // 假设 User 实体存放在 user.ts
import { CURRENT_TIMESTAMP, DATETIME_TYPE } from "src/utils/orm";

export class OperationLog {
  id!: number;
  path!: string; // 请求的路径
  type!: string; // 请求类型 (query, mutation)
  input!: string; // 请求输入的数据，JSON 字符串
  output!: string; // 请求输出的数据，JSON 字符串
  durationMs!: number; // 请求耗时（毫秒）
  status!: string; // 请求状态 (OK, NON-OK)
  ip!: string; // 操作者的 IP 地址
  timestamp!: Date; // 记录请求的时间
  operator: User | null; // 操作者（与 User 实体关联）

  constructor(init: {
    path: string;
    type: string;
    input: string;
    output: string;
    durationMs: number;
    status: string;
    ip: string;
    operator: User | null; // 操作者
    timestamp?: Date;
  }) {
    this.path = init.path;
    this.type = init.type;
    this.input = init.input;
    this.output = init.output;
    this.durationMs = init.durationMs;
    this.status = init.status;
    this.ip = init.ip;
    this.operator = init.operator;
    this.timestamp = init.timestamp || new Date(); // 默认当前时间
  }
}

// 创建 OperationLog 的实体模式
export const operationLogEntitySchema = new EntitySchema({
  class: OperationLog,
  tableName: "operation_log", // 数据库表名
  name:"operation_log",
});

operationLogEntitySchema.addPrimaryKey("id", Number);
operationLogEntitySchema.addProperty("path", String);
operationLogEntitySchema.addProperty("type", String);
operationLogEntitySchema.addProperty("input", "text");
operationLogEntitySchema.addProperty("output", String);
operationLogEntitySchema.addProperty("durationMs", Number);
operationLogEntitySchema.addProperty("status", String);
operationLogEntitySchema.addProperty("ip", String);

// 正确添加 @ManyToOne 关系，并提供完整的 options 参数
operationLogEntitySchema.addManyToOne("operator", "User", {
  joinColumn: "user_id", // 指定外键列
  nullable: true,
});

operationLogEntitySchema.addProperty("timestamp", Date, {
  columnType: DATETIME_TYPE,
  defaultRaw: CURRENT_TIMESTAMP,
});
