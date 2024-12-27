import { Migration } from "@mikro-orm/migrations";

export class Migration20241227070312 extends Migration {

  async up(): Promise<void> {
    // eslint-disable-next-line @stylistic/max-len
    this.addSql("create table `knowledge_base_llm` (`id` int unsigned not null auto_increment primary key, `llm_name` varchar(255) not null default 'Qwen2.5-72B-Instruct', `llm_setting` json null, `knowledge_base_id` int unsigned not null, `create_time` DATETIME(6) not null default current_timestamp(6), `update_time` DATETIME(6) not null default current_timestamp(6)) default character set utf8mb4 engine = InnoDB;");
    // eslint-disable-next-line @stylistic/max-len
    this.addSql("alter table `knowledge_base_llm` add unique `knowledge_base_llm_knowledge_base_id_unique`(`knowledge_base_id`);");

    // eslint-disable-next-line @stylistic/max-len
    this.addSql("alter table `knowledge_base_llm` add constraint `knowledge_base_llm_knowledge_base_id_foreign` foreign key (`knowledge_base_id`) references `knowledge_base` (`id`) on update cascade;");
  }

  async down(): Promise<void> {
    this.addSql("drop table if exists `knowledge_base_llm`;");
  }

}
