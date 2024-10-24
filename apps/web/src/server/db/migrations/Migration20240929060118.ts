import { Migration } from "@mikro-orm/migrations";

export class Migration20240929060118 extends Migration {

  async up(): Promise<void> {
    // eslint-disable-next-line @stylistic/max-len
    this.addSql("create table `knowledge_base_user_relation` (`id` int unsigned not null auto_increment primary key, `knowledge_base_id` int unsigned not null, `user_id` int unsigned not null, `is_admin` tinyint(1) not null, `create_time` DATETIME(6) not null default current_timestamp(6)) default character set utf8mb4 engine = InnoDB;");
    // eslint-disable-next-line @stylistic/max-len
    this.addSql("alter table `knowledge_base_user_relation` add index `knowledge_base_user_relation_knowledge_base_id_index`(`knowledge_base_id`);");
    // eslint-disable-next-line @stylistic/max-len
    this.addSql("alter table `knowledge_base_user_relation` add index `knowledge_base_user_relation_user_id_index`(`user_id`);");

    // eslint-disable-next-line @stylistic/max-len
    this.addSql("alter table `knowledge_base_user_relation` add constraint `knowledge_base_user_relation_knowledge_base_id_foreign` foreign key (`knowledge_base_id`) references `knowledge_base` (`id`) on update cascade on delete cascade;");
    // eslint-disable-next-line @stylistic/max-len
    this.addSql("alter table `knowledge_base_user_relation` add constraint `knowledge_base_user_relation_user_id_foreign` foreign key (`user_id`) references `user` (`id`) on update cascade on delete cascade;");
  }

  async down(): Promise<void> {
    this.addSql("drop table if exists `knowledge_base_user_relation`;");
  }

}
