import { Migration } from "@mikro-orm/migrations";

export class Migration20250113021406 extends Migration {

  async up(): Promise<void> {
    // eslint-disable-next-line @stylistic/max-len
    this.addSql("alter table `knowledge_base_llm` add `permission` varchar(255) null default 'team', add `embed_model` varchar(255) null default 'BAAI/bge-large-zh-v1.5';");
  }

  async down(): Promise<void> {
    this.addSql("alter table `knowledge_base_llm` drop column `permission`;");
    this.addSql("alter table `knowledge_base_llm` drop column `embed_model`;");
  }

}
