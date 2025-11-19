import { EntitySchema } from "@mikro-orm/core";
import { CURRENT_TIMESTAMP, DATETIME_TYPE } from "src/utils/orm";

import { Department } from "./department";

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
  password!: string;
  delete: boolean;
  createTime?: Date;
  updateTime?: Date;
  department?: Department;
  title?: string;
  remark?: string;
  enabled: boolean;

  constructor(init: {
    name: string;
    identity: string;
    role: Role;
    phone?: string;
    email?: string;
    password: string;
    delete?: boolean;
    createTime?: Date;
    updateTime?: Date;
    department?: Department;
    title?: string;
    remark?: string;
    enabled: boolean;
  }) {
    this.name = init.name;
    this.identity = init.identity;
    this.role = init.role;
    this.phone = init.phone;
    this.email = init.email;
    this.password = init.password;
    this.delete = init.delete || false;
    this.department = init.department;
    this.title = init.title;
    this.remark = init.remark;
    this.enabled = init.enabled || true;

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
  tableName: "user",
  name: "user",
});

roleEntitySchema.addPrimaryKey("id", Number);
roleEntitySchema.addProperty("name", String);
roleEntitySchema.addProperty("identity", String);
roleEntitySchema.addEnum("role", String, { items: () => Role });
roleEntitySchema.addProperty("phone", String, { nullable: true });
roleEntitySchema.addProperty("email", String, { nullable: true });
roleEntitySchema.addProperty("password", String);
roleEntitySchema.addProperty("delete", Boolean, { default: false });
roleEntitySchema.addProperty("title", String, { nullable: true });
roleEntitySchema.addProperty("remark", String, { nullable: true });
roleEntitySchema.addProperty("enabled", Boolean, { default: true });
roleEntitySchema.addProperty("createTime", Date, { columnType: DATETIME_TYPE, defaultRaw: CURRENT_TIMESTAMP });
roleEntitySchema.addProperty("updateTime", Date, {
  columnType: DATETIME_TYPE, defaultRaw: CURRENT_TIMESTAMP, onUpdate: () => new Date(),
});
roleEntitySchema.addManyToOne("department", "Department", { nullable: true });
