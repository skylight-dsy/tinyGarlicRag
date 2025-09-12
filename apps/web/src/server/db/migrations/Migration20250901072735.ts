import { Migration } from "@mikro-orm/migrations";

export class Migration20250901072735 extends Migration {

  async up(): Promise<void> {
    // eslint-disable-next-line @stylistic/max-len
    this.addSql("create table `department` (`id` int unsigned not null auto_increment primary key, `name` varchar(255) not null, `path` varchar(255) null, `create_time` DATETIME(6) not null default current_timestamp(6), `parent_id` int unsigned null) default character set utf8mb4 engine = InnoDB;");
    this.addSql("alter table `department` add index `department_parent_id_index`(`parent_id`);");

    // eslint-disable-next-line @stylistic/max-len
    this.addSql("alter table `department` add constraint `department_parent_id_foreign` foreign key (`parent_id`) references `department` (`id`) on update cascade on delete set null;");

    this.addSql("alter table `user` drop column `department`;");

    this.addSql("alter table `user` add `department_id` int unsigned null;");
    // eslint-disable-next-line @stylistic/max-len
    this.addSql("alter table `user` add constraint `user_department_id_foreign` foreign key (`department_id`) references `department` (`id`) on update cascade on delete set null;");
    this.addSql("alter table `user` add index `user_department_id_index`(`department_id`);");
  }

  async down(): Promise<void> {
    this.addSql("alter table `department` drop foreign key `department_parent_id_foreign`;");

    this.addSql("alter table `user` drop foreign key `user_department_id_foreign`;");

    this.addSql("drop table if exists `department`;");

    this.addSql("alter table `user` drop index `user_department_id_index`;");
    this.addSql("alter table `user` drop column `department_id`;");

    this.addSql("alter table `user` add `department` varchar(255) null;");
  }

}
