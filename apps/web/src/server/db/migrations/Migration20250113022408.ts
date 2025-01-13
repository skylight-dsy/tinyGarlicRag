import { Migration } from "@mikro-orm/migrations";

export class Migration20250113022408 extends Migration {

  async up(): Promise<void> {
    this.addSql("alter table `knowledge_base_llm` drop column `embd_id`;");
  }

  async down(): Promise<void> {
    this.addSql("alter table `knowledge_base_llm` add `embd_id` varchar(255) null;");
  }

}
