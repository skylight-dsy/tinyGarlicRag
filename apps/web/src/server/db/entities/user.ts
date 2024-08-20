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
  delete: boolean;
  createTime?: Date;
  updateTime?: Date;

  constructor(init: {
    name: string;
    identity: string;
    role: Role;
    phone?: string;
    email?: string;
    delete?: boolean;
    createTime?: Date;
    updateTime?: Date;
  }) {
    this.name = init.name;
    this.identity = init.identity;
    this.role = init.role;
    this.phone = init.phone;
    this.email = init.email;
    this.delete = init.delete || false;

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
});

roleEntitySchema.addPrimaryKey("id", Number);
roleEntitySchema.addProperty("name", String);
roleEntitySchema.addProperty("identity", String);
roleEntitySchema.addEnum("role", String, { items: () => Role });
roleEntitySchema.addProperty("phone", String);
roleEntitySchema.addProperty("email", String);
roleEntitySchema.addProperty("delete", Boolean, { default: false });
roleEntitySchema.addProperty("createTime", Date, { columnType: DATETIME_TYPE, defaultRaw: CURRENT_TIMESTAMP });
roleEntitySchema.addProperty("updateTime", Date, {
  columnType: DATETIME_TYPE, defaultRaw: CURRENT_TIMESTAMP, onUpdate: () => new Date() });
