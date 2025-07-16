/* eslint-disable @stylistic/max-len */
import { Migration } from "@mikro-orm/migrations";

export class Migration20250630063712 extends Migration {

  async up(): Promise<void> {
    this.addSql("create table `user_conversation_essays` (`id` int unsigned not null auto_increment primary key, `conversation_id` int unsigned not null, `essay` text not null, `create_time` DATETIME(6) not null default current_timestamp(6)) default character set utf8mb4 engine = InnoDB;");
    this.addSql("alter table `user_conversation_essays` add index `user_conversation_essays_conversation_id_index`(`conversation_id`);");
    this.addSql("alter table `user_conversation_essays` add index `conversation_id_idx`(`conversation_id`);");
    this.addSql("alter table `user_conversation_essays` add index `create_time_idx`(`create_time`);");

    this.addSql("alter table `user_conversation_essays` add constraint `user_conversation_essays_conversation_id_foreign` foreign key (`conversation_id`) references `user_conversations` (`id`) on update cascade on delete cascade;");
  }

  async down(): Promise<void> {
    this.addSql("drop table if exists `user_conversation_essays`;");
  }

}
