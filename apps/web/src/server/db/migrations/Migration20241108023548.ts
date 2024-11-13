import { Migration } from "@mikro-orm/migrations";

export class Migration20241108023548 extends Migration {

  async up(): Promise<void> {
    // eslint-disable-next-line @stylistic/max-len
    this.addSql("create table `conversation_list` (`id` int unsigned not null auto_increment primary key, `knowledge_base_id` int not null, `conversation_name` varchar(255) not null, `user_id` int not null, `create_time` DATETIME(6) not null default current_timestamp(6)) default character set utf8mb4 engine = InnoDB;");

    this.addSql("drop table if exists `user_question`;");
  }

  async down(): Promise<void> {
    // eslint-disable-next-line @stylistic/max-len
    this.addSql("create table `user_question` (`id` int unsigned not null auto_increment primary key, `user_id` int unsigned not null, `question` varchar(255) not null, `system_answer` varchar(255) not null, `question_time` DATETIME(6) not null default current_timestamp(6)) default character set utf8mb4 engine = InnoDB;");
    this.addSql("alter table `user_question` add index `user_question_user_id_index`(`user_id`);");

    // eslint-disable-next-line @stylistic/max-len
    this.addSql("alter table `user_question` add constraint `user_question_user_id_foreign` foreign key (`user_id`) references `user` (`id`) on update cascade;");

    this.addSql("drop table if exists `conversation_list`;");
  }

}
