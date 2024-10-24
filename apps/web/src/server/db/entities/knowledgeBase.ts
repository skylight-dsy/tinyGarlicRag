import { EntitySchema } from "@mikro-orm/core";
import { CURRENT_TIMESTAMP, DATETIME_TYPE } from "src/utils/orm";

// 定义 KnowledgeBase 类，用于表示知识库实体
export class KnowledgeBase {
  // 知识库的唯一标识符
  id!: number;

  // 知识库的名称
  name: string;

  // 知识库的描述信息，非必填
  description?: string;

  // 关联到用户表的外键，用于表示哪个用户创建或拥有该知识库
  userId: number;

  // 知识库的创建时间，自动设置为当前时间
  createTime?: Date;

  // 知识库封面图片，Base64格式
  coverImage?: string;

  // 知识库的更新时间，自动更新为每次修改的时间
  updateTime?: Date;

  // 构造函数，用于初始化知识库实例
  constructor(init: {
    // 初始化时必须提供名称
    name: string;

    coverImage?: string;

    // 初始化时必须提供用户ID
    userId: number;

    // 描述信息是可选的
    description?: string;

    // 可选的创建时间，若不提供则使用默认值
    createTime?: Date;

    // 可选的更新时间，若不提供则使用默认值
    updateTime?: Date;
  }) {
    // 将传入的名称赋值给实例的 name 属性
    this.name = init.name;

    // 将传入的用户ID赋值给实例的 userId 属性
    this.userId = init.userId;

    // 将传入的描述信息赋值给实例的 description 属性
    this.description = init.description;

    this.coverImage = init.coverImage; // 新增封面图片属性

    // 如果提供了创建时间，则将其赋值给 createTime 属性
    if (init.createTime) {
      this.createTime = init.createTime;
    }

    // 如果提供了更新时间，则将其赋值给 updateTime 属性
    if (init.updateTime) {
      this.updateTime = init.updateTime;
    }
  }
}

// 使用 EntitySchema 创建 KnowledgeBase 实体模式
export const knowledgeBaseEntitySchema = new EntitySchema({
  // 关联到上面定义的 KnowledgeBase 类
  class: KnowledgeBase,
  name:"knowledge_base",
  tableName:"knowledge_base",
});

// 添加主键字段 id，并设置类型为 Number
knowledgeBaseEntitySchema.addPrimaryKey("id", Number);

// 添加 name 字段，类型为 String，用于存储知识库名称
knowledgeBaseEntitySchema.addProperty("name", String);

// 添加 description 字段，类型为 String，允许为空，用于存储知识库描述
knowledgeBaseEntitySchema.addProperty("description", String, { nullable: true });

// 添加 userId 字段，类型为 Number，用于存储关联的用户ID
knowledgeBaseEntitySchema.addProperty("userId", Number);

// 添加 createTime 字段，类型为 Date，默认值为当前时间，使用 DATETIME_TYPE 格式
knowledgeBaseEntitySchema.addProperty("createTime", Date, { columnType: DATETIME_TYPE, defaultRaw: CURRENT_TIMESTAMP });

// 添加 coverImage 字段，类型为 String，允许为空，用于存储知识库封面图片
knowledgeBaseEntitySchema.addProperty("coverImage", String, { nullable: true });

// 添加 updateTime 字段，类型为 Date，默认值为当前时间，使用 DATETIME_TYPE 格式
knowledgeBaseEntitySchema.addProperty("updateTime", Date, {
  // 默认值为当前时间
  columnType: DATETIME_TYPE, defaultRaw: CURRENT_TIMESTAMP,

  // 在每次更新记录时，将 updateTime 自动设置为当前时间
  onUpdate: () => new Date(),
});
