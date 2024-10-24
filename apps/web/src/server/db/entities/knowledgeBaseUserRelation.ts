import { Cascade, EntitySchema } from "@mikro-orm/core";
import { CURRENT_TIMESTAMP, DATETIME_TYPE } from "src/utils/orm";

import { KnowledgeBase } from "./knowledgeBase"; // 假设 KnowledgeBase 在同一目录下
import { User } from "./user"; // 假设 User 在同一目录下

// 知识库和用户关系实体
export class KnowledgeBaseUserRelation {
  id!: number;

  // 关联到 KnowledgeBase 实体
  knowledgeBase!: KnowledgeBase;

  // 关联到 User 实体
  user!: User;

  // 表示用户是管理员还是使用者
  isAdmin!: boolean;

  // 记录创建时间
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
  nullable: false, // 不允许为空
  cascade: [Cascade.PERSIST, Cascade.REMOVE], // 使用 Cascade 枚举类型
});

// 添加多对一关系到 User
knowledgeBaseUserRelationEntitySchema.addManyToOne("user", "User", {
  nullable: false, // 不允许为空
  cascade: [Cascade.PERSIST, Cascade.REMOVE], // 使用 Cascade 枚举类型
});

// 添加 isAdmin 字段，用于标识用户是否为管理员
knowledgeBaseUserRelationEntitySchema.addProperty("isAdmin", Boolean);

// 添加 createTime 字段，默认值为当前时间
knowledgeBaseUserRelationEntitySchema.addProperty("createTime", Date, {
  columnType: DATETIME_TYPE,
  defaultRaw: CURRENT_TIMESTAMP,
});
