/* eslint-disable @stylistic/max-len */
import { Migration } from "@mikro-orm/migrations";

export class Migration20250515090653 extends Migration {

  async up(): Promise<void> {
    this.addSql("alter table `user_favorite_knowledge_base` drop foreign key `user_favorite_knowledge_base_knowledge_base_id_foreign`;");
    this.addSql("alter table `user_favorite_knowledge_base` drop foreign key `user_favorite_knowledge_base_user_id_foreign`;");

    this.addSql("alter table `user_favorite_knowledge_base` add constraint `user_favorite_knowledge_base_knowledge_base_id_foreign` foreign key (`knowledge_base_id`) references `knowledge_base` (`id`) on update cascade on delete cascade;");
    this.addSql("alter table `user_favorite_knowledge_base` add constraint `user_favorite_knowledge_base_user_id_foreign` foreign key (`user_id`) references `user` (`id`) on update cascade on delete cascade;");
  }

  async down(): Promise<void> {
    this.addSql("alter table `user_favorite_knowledge_base` drop foreign key `user_favorite_knowledge_base_knowledge_base_id_foreign`;");
    this.addSql("alter table `user_favorite_knowledge_base` drop foreign key `user_favorite_knowledge_base_user_id_foreign`;");

    this.addSql("alter table `user_favorite_knowledge_base` add constraint `user_favorite_knowledge_base_knowledge_base_id_foreign` foreign key (`knowledge_base_id`) references `knowledge_base` (`id`) on update cascade;");
    this.addSql("alter table `user_favorite_knowledge_base` add constraint `user_favorite_knowledge_base_user_id_foreign` foreign key (`user_id`) references `user` (`id`) on update cascade;");
  }

}
