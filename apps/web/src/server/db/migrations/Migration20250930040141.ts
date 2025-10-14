/* eslint @stylistic/max-len: ["error", { "ignoreStrings": true }] */
import { Migration } from "@mikro-orm/migrations";

export class Migration20250930040141 extends Migration {

  async up(): Promise<void> {
    this.addSql("create table `department_user_relation` (`id` int unsigned not null auto_increment primary key, `department_id` int unsigned not null, `user_id` int unsigned not null, `create_time` DATETIME(6) not null default current_timestamp(6)) default character set utf8mb4 engine = InnoDB;");
    this.addSql("alter table `department_user_relation` add index `department_user_relation_department_id_index`(`department_id`);");
    this.addSql("alter table `department_user_relation` add index `department_user_relation_user_id_index`(`user_id`);");

    this.addSql("alter table `department_user_relation` add constraint `department_user_relation_department_id_foreign` foreign key (`department_id`) references `department` (`id`) on update cascade;");
    this.addSql("alter table `department_user_relation` add constraint `department_user_relation_user_id_foreign` foreign key (`user_id`) references `user` (`id`) on update cascade;");

    // 迁移旧数据（去重避免重复插入）
    this.addSql(`
      INSERT INTO department_user_relation (user_id, department_id)
      SELECT id AS user_id, department_id
      FROM user
      WHERE department_id IS NOT NULL;
    `);
  }

  async down(): Promise<void> {
    this.addSql("drop table if exists `department_user_relation`;");
  }

}
