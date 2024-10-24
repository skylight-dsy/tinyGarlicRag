import { EntitySchema } from "@mikro-orm/core";
import { CURRENT_TIMESTAMP, DATETIME_TYPE } from "src/utils/orm";

import { Agreement } from "./protocol"; // 假设 Agreement 实体文件已经存在
import { User } from "./user"; // 假设 User 实体文件已经存在

// UserAgreement 实体类定义
export class UserAgreement {
  id!: number; // 记录ID
  user!: User; // 关联用户
  agreement!: Agreement; // 关联协议
  signTime!: Date; // 签署时间
  isAgreed!: boolean; // 是否同意，默认不同意

  constructor(init: {
    user: User;
    agreement: Agreement;
    signTime?: Date;
    isAgreed?: boolean;
  }) {
    this.user = init.user;
    this.agreement = init.agreement;
    // 设置签署时间，默认值为当前时间
    if (init.signTime) {
      this.signTime = init.signTime;
    } else {
      this.signTime = new Date(); // 默认当前时间
    }

    // 设置是否同意协议，默认值为 false（不同意）
    this.isAgreed = init.isAgreed !== undefined ? init.isAgreed : false;
  }
}

// UserAgreement 的 EntitySchema 定义
export const userAgreementEntitySchema = new EntitySchema({
  class: UserAgreement, // 使用上面定义的类
  tableName: "user_agreement", // 对应的表名
  name: "user_agreement", // Entity 名称
});

userAgreementEntitySchema.addPrimaryKey("id", Number); // 记录ID

// 使用 ManyToOne 关联 User
userAgreementEntitySchema.addManyToOne("user", "User", { nullable: false });

// 使用 ManyToOne 关联 Agreement
userAgreementEntitySchema.addManyToOne("agreement", "Agreement", { nullable: false });

// 签署时间字段，默认当前时间
userAgreementEntitySchema.addProperty("signTime", Date, {
  columnType: DATETIME_TYPE,
  defaultRaw: CURRENT_TIMESTAMP, // 默认当前时间
});

// 是否同意字段，默认值为 false（不同意）
userAgreementEntitySchema.addProperty("isAgreed", Boolean, {
  default: false, // 默认值为 false（不同意）
  nullable: false, // 字段不能为空
});
