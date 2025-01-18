import { Migration } from "@mikro-orm/migrations";

export class Migration20250117061719 extends Migration {

  async up(): Promise<void> {
    this.addSql("alter table `knowledge_base_llm` modify `system_prompt` text;");
  }

  async down(): Promise<void> {
    this.addSql("alter table `knowledge_base_llm` modify `system_prompt` varchar(255);");
  }

}
