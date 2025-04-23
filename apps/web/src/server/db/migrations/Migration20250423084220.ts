/* eslint-disable @stylistic/max-len */
import { Migration } from "@mikro-orm/migrations";

export class Migration20250423084220 extends Migration {

  async up(): Promise<void> {
    // eslint-disable-next-line @stylistic/max-len
    this.addSql("create table `user_favorite_knowledge_base` (`id` int unsigned not null auto_increment primary key, `knowledge_base_id` int unsigned not null, `user_id` int unsigned not null, `create_time` DATETIME(6) not null default current_timestamp(6)) default character set utf8mb4 engine = InnoDB;");
    this.addSql("alter table `user_favorite_knowledge_base` add index `user_favorite_knowledge_base_knowledge_base_id_index`(`knowledge_base_id`);");
    this.addSql("alter table `user_favorite_knowledge_base` add index `user_favorite_knowledge_base_user_id_index`(`user_id`);");

    this.addSql("alter table `user_favorite_knowledge_base` add constraint `user_favorite_knowledge_base_knowledge_base_id_foreign` foreign key (`knowledge_base_id`) references `knowledge_base` (`id`) on update cascade;");
    this.addSql("alter table `user_favorite_knowledge_base` add constraint `user_favorite_knowledge_base_user_id_foreign` foreign key (`user_id`) references `user` (`id`) on update cascade;");
  }

  async down(): Promise<void> {
    this.addSql("drop table if exists `user_favorite_knowledge_base`;");
  }

}
