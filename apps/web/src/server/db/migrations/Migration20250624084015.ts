/* eslint-disable @stylistic/max-len */
import { Migration } from "@mikro-orm/migrations";

export class Migration20250624084015 extends Migration {

  async up(): Promise<void> {
    this.addSql("alter table `user_favorite_knowledge_base` drop foreign key `user_favorite_knowledge_base_user_id_foreign`;");

    this.addSql("alter table `user_conversations` add `report` json null;");

    this.addSql("alter table `user_favorite_knowledge_base` add constraint `user_favorite_knowledge_base_user_id_foreign` foreign key (`user_id`) references `user` (`id`) on update cascade;");
  }

  async down(): Promise<void> {
    this.addSql("alter table `user_favorite_knowledge_base` drop foreign key `user_favorite_knowledge_base_user_id_foreign`;");

    this.addSql("alter table `user_conversations` drop column `report`;");

    this.addSql("alter table `user_favorite_knowledge_base` add constraint `user_favorite_knowledge_base_user_id_foreign` foreign key (`user_id`) references `user` (`id`) on update cascade on delete cascade;");
  }

}
