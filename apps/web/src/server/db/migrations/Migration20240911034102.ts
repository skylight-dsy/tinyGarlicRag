/* eslint-disable @stylistic/max-len */
import { Migration } from "@mikro-orm/migrations";

export class Migration20240911034102 extends Migration {

  async up(): Promise<void> {
    this.addSql("create table `user_conversations` (`id` int unsigned not null auto_increment primary key, `user_id` int unsigned not null, `knowledge_base_name` varchar(255) not null, `question` varchar(255) not null, `answer` varchar(255) not null, `create_time` DATETIME(6) not null default current_timestamp(6)) default character set utf8mb4 engine = InnoDB;");
    this.addSql("alter table `user_conversations` add index `user_conversations_user_id_index`(`user_id`);");

    this.addSql("alter table `user_conversations` add constraint `user_conversations_user_id_foreign` foreign key (`user_id`) references `user` (`id`) on update cascade;");
  }

  async down(): Promise<void> {
    this.addSql("drop table if exists `user_conversations`;");
  }

}
