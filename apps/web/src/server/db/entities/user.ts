import { EntitySchema } from "@mikro-orm/core";
import { CURRENT_TIMESTAMP, DATETIME_TYPE } from "src/utils/orm";

export enum Role {
  USER = "USER",
  LIBRARY_ADMIN = "LIBRARY_ADMIN",
  ADMIN = "ADMIN",
}

export class User {
  id!: number;
  name: string;
  identity: string;
  role: Role;
  phone?: string;
  email?: string;
  password!: string; // 添加密码字段
  delete: boolean;
  createTime?: Date;
  updateTime?: Date;
  department?: string;

  constructor(init: {
    name: string;
    identity: string;
    role: Role;
    phone?: string;
    email?: string;
    password: string; // 在构造函数中添加密码字段
    delete?: boolean;
    createTime?: Date;
    updateTime?: Date;
    department?: string;
  }) {
    this.name = init.name;
    this.identity = init.identity;
    this.role = init.role;
    this.phone = init.phone;
    this.email = init.email;
    this.password = init.password; // 初始化密码
    this.delete = init.delete || false;
    this.department = init.department;

    if (init.createTime) {
      this.createTime = init.createTime;
    }

    if (init.updateTime) {
      this.updateTime = init.updateTime;
    }
  }
}

export const roleEntitySchema = new EntitySchema({
  class: User,
  tableName:"user",
  name:"user",
});

roleEntitySchema.addPrimaryKey("id", Number);
roleEntitySchema.addProperty("name", String);
roleEntitySchema.addProperty("identity", String);
roleEntitySchema.addEnum("role", String, { items: () => Role });
roleEntitySchema.addProperty("phone", String);
roleEntitySchema.addProperty("email", String);
roleEntitySchema.addProperty("password", String); // 添加密码字段到 schema 中
roleEntitySchema.addProperty("delete", Boolean, { default: false });
roleEntitySchema.addProperty("createTime", Date, { columnType: DATETIME_TYPE, defaultRaw: CURRENT_TIMESTAMP });
roleEntitySchema.addProperty("updateTime", Date, {
  columnType: DATETIME_TYPE, defaultRaw: CURRENT_TIMESTAMP, onUpdate: () => new Date() });
roleEntitySchema.addProperty("department", String, { nullable: true }); // 设置 department 为可选字段
