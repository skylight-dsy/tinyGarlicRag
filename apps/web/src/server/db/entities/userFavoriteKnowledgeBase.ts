import { Cascade, EntitySchema } from "@mikro-orm/core";
import { CURRENT_TIMESTAMP, DATETIME_TYPE } from "src/utils/orm";

import { KnowledgeBase } from "./knowledgeBase";
import { User } from "./user";

export class UserFavoriteKnowledgeBase {
  id!: number; // 主键
  knowledgeBase!: KnowledgeBase; // 多对一关系，指向 KnowledgeBase 表
  user!: User; // 多对一关系，指向 User 表
  createTime?: Date; // 收藏时间

  constructor(init: { knowledgeBase: KnowledgeBase; user: User; createTime?: Date }) {
    this.knowledgeBase = init.knowledgeBase;
    this.user = init.user;
    this.createTime = init.createTime || new Date();
  }
}

// UserFavoriteKnowledgeBase 实体 schema
export const userFavoriteKnowledgeBaseEntitySchema = new EntitySchema({
  class: UserFavoriteKnowledgeBase,
  tableName: "user_favorite_knowledge_base",
  name: "UserFavoriteKnowledgeBase",
});

// 添加主键
userFavoriteKnowledgeBaseEntitySchema.addPrimaryKey("id", Number);

// 添加多对一关系到 KnowledgeBase 表
userFavoriteKnowledgeBaseEntitySchema.addManyToOne("knowledgeBase", "KnowledgeBase", {
  nullable: false,
  cascade: [Cascade.PERSIST, Cascade.REMOVE], // 级联保存
});

// 添加多对一关系到 User 表
userFavoriteKnowledgeBaseEntitySchema.addManyToOne("user", "User", {
  nullable: false,
  cascade: [Cascade.PERSIST, Cascade.REMOVE], // 级联保存
});

// 添加 createTime 字段
userFavoriteKnowledgeBaseEntitySchema.addProperty("createTime", Date, {
  columnType: DATETIME_TYPE,
  defaultRaw: CURRENT_TIMESTAMP,
});
