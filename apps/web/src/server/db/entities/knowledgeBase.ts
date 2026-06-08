import { EntitySchema } from "@mikro-orm/core";
import { CURRENT_TIMESTAMP, DATETIME_TYPE } from "src/utils/orm";

export enum PublishStatus {
  DRAFT = "draft",
  PUBLISHED = "published",
  TAKEDOWN = "takedown",
  BANNED = "banned",
}

// 定义 KnowledgeBase 类，用于表示智能体实体
export class KnowledgeBase {
  id!: number; // 智能体的唯一标识符
  name: string; // 智能体的名称
  description?: string; // 智能体的描述信息，非必填
  userId: number; // 关联到用户表的外键
  createTime?: Date; // 智能体的创建时间，自动设置为当前时间
  coverImage?: string; // 智能体封面图片，Base64格式
  updateTime?: Date; // 智能体的更新时间
  isPublished: boolean = true; // 标记是否已发布（保留与 publishStatus 双写）
  publishStatus: PublishStatus = PublishStatus.DRAFT; // 发布状态：草稿/已发布/已下架/已封禁
  publishedSnapshot?: string; // 最近一次审核通过时的「审核字段」JSON 快照，端用户读取时回退到此
  lastRejectReason?: string; // 最近一次审核被驳回的理由（用于 banner 留痕）
  lastRejectTime?: Date; // 最近一次审核被驳回的时间
  // ↓ Phase 2/3 占位（字段已迁但功能未上线）
  takedownReason?: string;
  takedownBy?: number;
  takedownTime?: Date;
  takedownActor?: "self" | "admin";
  bannedReason?: string;
  bannedBy?: number;
  bannedTime?: Date;
  knowledgeBaseId?: string; // 远程后端返回的智能体唯一ID
  permission: "team" | "public" | "me"; // 智能体的权限类型
  favoriteCount: number = 0; // 用户收藏该知识库的次数，默认值为 0

  // 构造函数，用于初始化智能体实例
  constructor(init: {
    name: string;
    userId: number;
    description?: string;
    coverImage?: string;
    createTime?: Date;
    updateTime?: Date;
    isPublished?: boolean;
    publishStatus?: PublishStatus;
    publishedSnapshot?: string;
    lastRejectReason?: string;
    lastRejectTime?: Date;
    knowledgeBaseId?: string;
    permission?: "team" | "public" | "me";
    favoriteCount?: number;
  }) {
    this.name = init.name;
    this.userId = init.userId;
    this.description = init.description;
    this.coverImage = init.coverImage;
    this.createTime = init.createTime || new Date();
    this.updateTime = init.updateTime || new Date();
    this.isPublished = init.isPublished ?? false; // 默认为 false（草稿态）
    this.publishStatus = init.publishStatus ?? PublishStatus.DRAFT;
    this.publishedSnapshot = init.publishedSnapshot;
    this.lastRejectReason = init.lastRejectReason;
    this.lastRejectTime = init.lastRejectTime;
    this.knowledgeBaseId = init.knowledgeBaseId;
    this.permission = init.permission ?? "team";
    this.favoriteCount = init.favoriteCount ?? 0; // 默认为 0
  }
}

// 使用 EntitySchema 创建 KnowledgeBase 实体模式
export const knowledgeBaseEntitySchema = new EntitySchema({
  class: KnowledgeBase,
  name: "knowledge_base",
  tableName: "knowledge_base",
});

// 添加主键字段 id，并设置类型为 Number
knowledgeBaseEntitySchema.addPrimaryKey("id", Number);

// 添加 name 字段，类型为 String，用于存储智能体名称
knowledgeBaseEntitySchema.addProperty("name", String);

// 添加 description 字段，类型为 String，允许为空，用于存储智能体描述
knowledgeBaseEntitySchema.addProperty("description", String, { nullable: true });

// 后端返回的智能体ID
knowledgeBaseEntitySchema.addProperty("knowledgeBaseId", String, { nullable: true });

// 添加 userId 字段，类型为 Number，用于存储关联的用户ID
knowledgeBaseEntitySchema.addProperty("userId", Number);

// 添加 createTime 字段，类型为 Date，默认值为当前时间，使用 DATETIME_TYPE 格式
knowledgeBaseEntitySchema.addProperty("createTime", Date, {
  columnType: DATETIME_TYPE,
  defaultRaw: CURRENT_TIMESTAMP,
});

// 添加 coverImage 字段，类型为 String，允许为空，用于存储智能体封面图片
knowledgeBaseEntitySchema.addProperty("coverImage", "longtext", { nullable: true, columnType: "longtext" });

// 添加 updateTime 字段，类型为 Date，默认值为当前时间，使用 DATETIME_TYPE 格式
knowledgeBaseEntitySchema.addProperty("updateTime", Date, {
  columnType: DATETIME_TYPE,
  defaultRaw: CURRENT_TIMESTAMP,
  onUpdate: () => new Date(),
});

// 添加 isPublished 字段，类型为 Boolean，默认值为 true
knowledgeBaseEntitySchema.addProperty("isPublished", Boolean, {
  default: true,
});

knowledgeBaseEntitySchema.addProperty("publishStatus", String, {
  default: PublishStatus.DRAFT,
  fieldName: "publish_status",
});

knowledgeBaseEntitySchema.addProperty("publishedSnapshot", "text", {
  nullable: true,
  columnType: "text",
  fieldName: "published_snapshot",
});

knowledgeBaseEntitySchema.addProperty("lastRejectReason", String, {
  nullable: true,
  length: 500,
  fieldName: "last_reject_reason",
});

knowledgeBaseEntitySchema.addProperty("lastRejectTime", Date, {
  nullable: true,
  columnType: DATETIME_TYPE,
  fieldName: "last_reject_time",
});

// Phase 2/3 占位字段
knowledgeBaseEntitySchema.addProperty("takedownReason", String, {
  nullable: true,
  length: 500,
  fieldName: "takedown_reason",
});
knowledgeBaseEntitySchema.addProperty("takedownBy", Number, {
  nullable: true,
  fieldName: "takedown_by",
});
knowledgeBaseEntitySchema.addProperty("takedownTime", Date, {
  nullable: true,
  columnType: DATETIME_TYPE,
  fieldName: "takedown_time",
});
knowledgeBaseEntitySchema.addProperty("takedownActor", String, {
  nullable: true,
  length: 16,
  fieldName: "takedown_actor",
});
knowledgeBaseEntitySchema.addProperty("bannedReason", String, {
  nullable: true,
  length: 500,
  fieldName: "banned_reason",
});
knowledgeBaseEntitySchema.addProperty("bannedBy", Number, {
  nullable: true,
  fieldName: "banned_by",
});
knowledgeBaseEntitySchema.addProperty("bannedTime", Date, {
  nullable: true,
  columnType: DATETIME_TYPE,
  fieldName: "banned_time",
});

// 添加 permission 字段，类型为 String，默认值为 team
knowledgeBaseEntitySchema.addProperty("permission", String, {
  default: "team",
});

// 添加 favoriteCount 字段，类型为 Number，默认值为 0
knowledgeBaseEntitySchema.addProperty("favoriteCount", Number, {
  default: 0,
  nullable: false,
});
