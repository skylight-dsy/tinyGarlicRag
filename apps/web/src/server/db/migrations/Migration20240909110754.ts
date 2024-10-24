import { Migration } from "@mikro-orm/migrations";

export class Migration20240909110754 extends Migration {

  async up(): Promise<void> {
    // eslint-disable-next-line @stylistic/max-len
    this.addSql("create table `operation_log` (`id` int unsigned not null auto_increment primary key, `path` varchar(255) not null, `type` varchar(255) not null, `input` varchar(255) not null, `output` varchar(255) not null, `duration_ms` int not null, `status` varchar(255) not null, `ip` varchar(255) not null, `timestamp` DATETIME(6) not null default current_timestamp(6)) default character set utf8mb4 engine = InnoDB;");

    // eslint-disable-next-line @stylistic/max-len
    this.addSql("create table `unsatisfactory_answer` (`id` int unsigned not null auto_increment primary key, `user_id` int unsigned not null, `question` varchar(255) not null, `unsatisfactory_answer` varchar(255) not null, `knowledge_base` varchar(255) not null, `feedback_time` DATETIME(6) not null default current_timestamp(6)) default character set utf8mb4 engine = InnoDB;");
    this.addSql("alter table `unsatisfactory_answer` add index `unsatisfactory_answer_user_id_index`(`user_id`);");

    // eslint-disable-next-line @stylistic/max-len
    this.addSql("alter table `unsatisfactory_answer` add constraint `unsatisfactory_answer_user_id_foreign` foreign key (`user_id`) references `user` (`id`) on update cascade;");
  }

  async down(): Promise<void> {
    this.addSql("drop table if exists `operation_log`;");

    this.addSql("drop table if exists `unsatisfactory_answer`;");
  }

}
