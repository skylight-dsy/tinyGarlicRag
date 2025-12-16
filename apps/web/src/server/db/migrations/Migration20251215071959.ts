/* eslint-disable @stylistic/max-len */
import { Migration } from "@mikro-orm/migrations";

export class Migration20251215071959 extends Migration {

  async up(): Promise<void> {
    this.addSql("drop table if exists `model_usage_log`;");
    this.addSql("drop table if exists `report_section_file_references`;");

    this.addSql("create table `model_usage_log` (`id` int unsigned not null auto_increment primary key, `model_id` int unsigned not null, `date` date not null, `token_usage` int not null default 0, `invoke_times` int not null default 0, `create_time` DATETIME(6) not null default current_timestamp(6)) default character set utf8mb4 engine = InnoDB;");
    this.addSql("alter table `model_usage_log` add index `model_usage_log_model_id_index`(`model_id`);");
    this.addSql("alter table `model_usage_log` add unique index `unique_model_date`(`model_id`, `date`);");

    this.addSql("create table `report_section_file_references` (`id` int unsigned not null auto_increment primary key, `conversation_id` int unsigned not null, `outline_index` int not null, `section_index` int not null, `section_title` varchar(255) not null, `file_names` json not null, `create_time` DATETIME(6) not null default current_timestamp(6)) default character set utf8mb4 engine = InnoDB;");
    this.addSql("alter table `report_section_file_references` add index `report_section_file_references_conversation_id_index`(`conversation_id`);");
    this.addSql("alter table `report_section_file_references` add index `conversation_id_idx`(`conversation_id`);");
    this.addSql("alter table `report_section_file_references` add index `outline_section_idx`(`outline_index`, `section_index`);");
    this.addSql("alter table `report_section_file_references` add index `create_time_idx`(`create_time`);");

    this.addSql("alter table `model_usage_log` add constraint `model_usage_log_model_id_foreign` foreign key (`model_id`) references `model` (`id`) on update cascade;");
    this.addSql("alter table `report_section_file_references` add constraint `report_section_file_references_conversation_id_foreign` foreign key (`conversation_id`) references `user_conversations` (`id`) on update cascade on delete cascade;");

    this.addSql("alter table `user` modify `delete` tinyint not null default false;");
  }

  async down(): Promise<void> {
    this.addSql("drop table if exists `model_usage_log`;");
    this.addSql("drop table if exists `report_section_file_references`;");
    this.addSql("alter table `user` modify `delete` tinyint(1) not null default false;");
  }

}
