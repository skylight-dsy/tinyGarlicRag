import { Migration } from "@mikro-orm/migrations";

export class Migration20241218072044 extends Migration {

  async up(): Promise<void> {
    this.addSql("alter table `user_conversations` drop column `knowledge_base_name`;");

    this.addSql("alter table `user_conversations` add `is_processed` tinyint(1) not null default false;");
    this.addSql("alter table `user_conversations` modify `knowledge_base_id` int unsigned not null;");
    // eslint-disable-next-line @stylistic/max-len
    this.addSql("alter table `user_conversations` add constraint `user_conversations_knowledge_base_id_foreign` foreign key (`knowledge_base_id`) references `knowledge_base` (`id`) on update cascade;");
    // eslint-disable-next-line @stylistic/max-len
    this.addSql("alter table `user_conversations` add index `user_conversations_knowledge_base_id_index`(`knowledge_base_id`);");
  }

  async down(): Promise<void> {
    this.addSql("alter table `user_conversations` drop foreign key `user_conversations_knowledge_base_id_foreign`;");

    this.addSql("alter table `user_conversations` drop index `user_conversations_knowledge_base_id_index`;");
    this.addSql("alter table `user_conversations` drop column `is_processed`;");

    this.addSql("alter table `user_conversations` add `knowledge_base_name` varchar(255) not null;");
    this.addSql("alter table `user_conversations` modify `knowledge_base_id` int not null;");
  }

}
