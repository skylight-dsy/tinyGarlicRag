import { Migration } from "@mikro-orm/migrations";

export class Migration20241213020136 extends Migration {

  async up(): Promise<void> {
    // eslint-disable-next-line @stylistic/max-len
    this.addSql("alter table `knowledge_base_user_relation` drop foreign key `knowledge_base_user_relation_knowledge_base_id_foreign`;");
    // eslint-disable-next-line @stylistic/max-len
    this.addSql("alter table `knowledge_base_user_relation` drop foreign key `knowledge_base_user_relation_user_id_foreign`;");

    // eslint-disable-next-line @stylistic/max-len
    this.addSql("alter table `knowledge_base_user_relation` add constraint `knowledge_base_user_relation_knowledge_base_id_foreign` foreign key (`knowledge_base_id`) references `knowledge_base` (`id`) on update cascade;");
    // eslint-disable-next-line @stylistic/max-len
    this.addSql("alter table `knowledge_base_user_relation` add constraint `knowledge_base_user_relation_user_id_foreign` foreign key (`user_id`) references `user` (`id`) on update cascade;");
  }

  async down(): Promise<void> {
    // eslint-disable-next-line @stylistic/max-len
    this.addSql("alter table `knowledge_base_user_relation` drop foreign key `knowledge_base_user_relation_knowledge_base_id_foreign`;");
    // eslint-disable-next-line @stylistic/max-len
    this.addSql("alter table `knowledge_base_user_relation` drop foreign key `knowledge_base_user_relation_user_id_foreign`;");

    // eslint-disable-next-line @stylistic/max-len
    this.addSql("alter table `knowledge_base_user_relation` add constraint `knowledge_base_user_relation_knowledge_base_id_foreign` foreign key (`knowledge_base_id`) references `knowledge_base` (`id`) on update cascade on delete cascade;");
    // eslint-disable-next-line @stylistic/max-len
    this.addSql("alter table `knowledge_base_user_relation` add constraint `knowledge_base_user_relation_user_id_foreign` foreign key (`user_id`) references `user` (`id`) on update cascade on delete cascade;");
  }

}
