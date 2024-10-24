import { EntitySchema } from "@mikro-orm/core";
import { CURRENT_TIMESTAMP, DATETIME_TYPE } from "src/utils/orm";

import { User } from "./user"; // 假设 User 实体文件已经存在

// Agreement 实体类定义
export class Agreement {
  id!: number; // 协议ID
  user!: User; // 与用户关联的 userID
  agreementContent!: string; // 协议内容
  name!: string; // 协议名称
  createTime!: Date; // 协议创建日期
  expireTime!: Date | null; // 协议失效时间
  isActive!: boolean; // 是否有效

  constructor(init: {
    user: User;
    agreementContent: string;
    name: string;
    createTime?: Date;
    expireTime?: Date | null;
    isActive?: boolean;
  }) {
    this.user = init.user;
    this.agreementContent = init.agreementContent;
    this.name = init.name; // 初始化协议名称

    // 设置协议创建时间，默认值为当前时间
    if (init.createTime) {
      this.createTime = init.createTime;
    } else {
      this.createTime = new Date(); // 默认当前时间
    }

    // 设置协议失效时间，默认值为 null 表示永久有效
    if (init.expireTime) {
      this.expireTime = init.expireTime;
    } else {
      this.expireTime = null; // 默认不传值时为永久有效
    }

    // 设置协议是否有效，默认值为 false
    if (init.isActive !== undefined) {
      this.isActive = init.isActive;
    } else {
      this.isActive = false; // 默认协议无效
    }
  }
}

// Agreement 的 EntitySchema 定义
export const agreementEntitySchema = new EntitySchema({
  class: Agreement, // 使用上面定义的类
  tableName: "agreement", // 对应的表名
  name: "agreement", // Entity 名称
});

agreementEntitySchema.addPrimaryKey("id", Number); // 协议ID

// 使用 type 关联 userID
agreementEntitySchema.addManyToOne("user", "User", { nullable: false });

// 协议内容字段
agreementEntitySchema.addProperty("agreementContent", "longtext", {
  columnType: "longtext",
});

// 协议名称字段
agreementEntitySchema.addProperty("name", String);

// 协议创建日期字段，默认当前时间
agreementEntitySchema.addProperty("createTime", Date, {
  columnType: DATETIME_TYPE,
  defaultRaw: CURRENT_TIMESTAMP,
});

// 协议失效时间字段，允许为空，表示永久有效
agreementEntitySchema.addProperty("expireTime", Date, {
  nullable: true, // 允许为空，表示永久有效
});

// 新增 isActive 字段，默认值为 false
agreementEntitySchema.addProperty("isActive", Boolean, {
  default: false, // 默认值为 false
  nullable: false, // 字段不能为空
});
