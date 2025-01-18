import { Migration } from "@mikro-orm/migrations";

export class Migration20250117061925 extends Migration {

  async up(): Promise<void> {
    this.addSql("alter table `knowledge_base_llm` modify `prompt` text;");
  }

  async down(): Promise<void> {
    this.addSql("alter table `knowledge_base_llm` modify `prompt` varchar(255);");
  }

}
