/* eslint-disable @stylistic/max-len */
import { Migration } from "@mikro-orm/migrations";

export class Migration20250113082426 extends Migration {

  async up(): Promise<void> {
    this.addSql("alter table `user_conversations` drop foreign key `user_conversations_knowledge_base_id_foreign`;");

    this.addSql("alter table `user_conversations` add constraint `user_conversations_knowledge_base_id_foreign` foreign key (`knowledge_base_id`) references `knowledge_base` (`id`) on update cascade on delete cascade;");
  }

  async down(): Promise<void> {
    this.addSql("alter table `user_conversations` drop foreign key `user_conversations_knowledge_base_id_foreign`;");

    this.addSql("alter table `user_conversations` add constraint `user_conversations_knowledge_base_id_foreign` foreign key (`knowledge_base_id`) references `knowledge_base` (`id`) on update cascade;");
  }

}
