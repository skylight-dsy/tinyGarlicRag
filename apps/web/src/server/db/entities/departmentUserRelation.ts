import { Cascade, EntitySchema } from "@mikro-orm/core";
import { CURRENT_TIMESTAMP, DATETIME_TYPE } from "src/utils/orm";

import { Department } from "./department";
import { User } from "./user";

export class DepartmentUserRelation {
  id!: number;
  department!: Department;
  user!: User;
  createTime?: Date;

  constructor(init: {
    department: Department;
    user: User;
    createTime?: Date;
  }) {
    this.department = init.department;
    this.user = init.user;
    if (init.createTime) {
      this.createTime = init.createTime;
    }
  }
}

// DepartmentUserRelation 实体 schema
export const departmentUserRelationEntitySchema = new EntitySchema({
  class: DepartmentUserRelation,
  tableName: "department_user_relation",
  name: "DepartmentUserRelation",
});

// 添加主键
departmentUserRelationEntitySchema.addPrimaryKey("id", Number);

// 添加多对一关系到 Department
departmentUserRelationEntitySchema.addManyToOne("department", "Department", {
  nullable: false,
  cascade: [Cascade.PERSIST], // 不级联删除
});

// 添加多对一关系到 User
departmentUserRelationEntitySchema.addManyToOne("user", "User", {
  nullable: false,
  cascade: [Cascade.PERSIST], // 不级联删除
});

// 添加 createTime 字段
departmentUserRelationEntitySchema.addProperty("createTime", Date, {
  columnType: DATETIME_TYPE,
  defaultRaw: CURRENT_TIMESTAMP,
});
