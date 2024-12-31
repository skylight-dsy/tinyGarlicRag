import { Migration } from "@mikro-orm/migrations";

export class Migration20241230164012 extends Migration {

  async up(): Promise<void> {
    this.addSql("alter table `knowledge_base_llm` modify `llm_id` varchar(255) not null default 'gpt-4o';");
  }

  async down(): Promise<void> {
    // eslint-disable-next-line @stylistic/max-len
    this.addSql("alter table `knowledge_base_llm` modify `llm_id` varchar(255) not null default 'Qwen2.5-72B-Instruct';");
  }

}
