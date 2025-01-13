import { Migration } from "@mikro-orm/migrations";

export class Migration20250113081423 extends Migration {

  async up(): Promise<void> {
    this.addSql("alter table `knowledge_base_llm` drop foreign key `knowledge_base_llm_knowledge_base_id_foreign`;");

    // eslint-disable-next-line @stylistic/max-len
    this.addSql("alter table `knowledge_base_llm` add constraint `knowledge_base_llm_knowledge_base_id_foreign` foreign key (`knowledge_base_id`) references `knowledge_base` (`id`) on update cascade on delete cascade;");
  }

  async down(): Promise<void> {
    this.addSql("alter table `knowledge_base_llm` drop foreign key `knowledge_base_llm_knowledge_base_id_foreign`;");

    // eslint-disable-next-line @stylistic/max-len
    this.addSql("alter table `knowledge_base_llm` add constraint `knowledge_base_llm_knowledge_base_id_foreign` foreign key (`knowledge_base_id`) references `knowledge_base` (`id`) on update cascade;");
  }

}
