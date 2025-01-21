import { Cascade, EntitySchema } from "@mikro-orm/core";
import { CURRENT_TIMESTAMP, DATETIME_TYPE } from "src/utils/orm";

import { KnowledgeBase } from "./knowledgeBase";
import { User } from "./user";

export class KnowledgeBaseUserRelation {
  id!: number;
  knowledgeBase!: KnowledgeBase;
  user!: User;
  isAdmin!: boolean;
  createTime?: Date;

  constructor(init: {
    knowledgeBase: KnowledgeBase;
    user: User;
    isAdmin: boolean;
    createTime?: Date;
  }) {
    this.knowledgeBase = init.knowledgeBase;
    this.user = init.user;
    this.isAdmin = init.isAdmin;
    if (init.createTime) {
      this.createTime = init.createTime;
    }
  }
}

// KnowledgeBaseUserRelation 实体 schema
export const knowledgeBaseUserRelationEntitySchema = new EntitySchema({
  class: KnowledgeBaseUserRelation,
  tableName: "knowledge_base_user_relation",
  name: "KnowledgeBaseUserRelation",
});

// 添加主键
knowledgeBaseUserRelationEntitySchema.addPrimaryKey("id", Number);

// 添加多对一关系到 KnowledgeBase
knowledgeBaseUserRelationEntitySchema.addManyToOne("knowledgeBase", "KnowledgeBase", {
  nullable: false,
  cascade: [Cascade.PERSIST], // 不级联删除
});

// 添加多对一关系到 User
knowledgeBaseUserRelationEntitySchema.addManyToOne("user", "User", {
  nullable: false,
  cascade: [Cascade.PERSIST], // 不级联删除
});

// 添加 isAdmin 字段
knowledgeBaseUserRelationEntitySchema.addProperty("isAdmin", Boolean);

// 添加 createTime 字段
knowledgeBaseUserRelationEntitySchema.addProperty("createTime", Date, {
  columnType: DATETIME_TYPE,
  defaultRaw: CURRENT_TIMESTAMP,
});
