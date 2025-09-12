// Department.ts
import { EntitySchema } from "@mikro-orm/core";
import { CURRENT_TIMESTAMP, DATETIME_TYPE } from "src/utils/orm";

export class Department {
  id!: number;
  name!: string;
  parent?: Department;
  path?: string;
  createTime?: Date;

  constructor(init: {
    name: string;
    parent?: Department;
    path?: string;
    createTime?: Date;
  }) {
    this.name = init.name;
    this.parent = init.parent;
    this.path = init.path;
    this.createTime = init.createTime;
  }
}

export const departmentEntitySchema = new EntitySchema({
  class: Department,
  tableName: "department",
  name: "department",
});

departmentEntitySchema.addPrimaryKey("id", Number);
departmentEntitySchema.addProperty("name", String);
departmentEntitySchema.addProperty("path", String, { nullable: true });
departmentEntitySchema.addProperty("createTime", Date, { columnType: DATETIME_TYPE, defaultRaw: CURRENT_TIMESTAMP });

// 关键：自关联多级部门（用 addManyToOne 建立自关联）
departmentEntitySchema.addManyToOne("parent", "Department", { nullable: true });
