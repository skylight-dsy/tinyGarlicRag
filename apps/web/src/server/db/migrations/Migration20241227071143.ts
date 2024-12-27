import { Migration } from "@mikro-orm/migrations";

export class Migration20241227071143 extends Migration {

  async up(): Promise<void> {
    // eslint-disable-next-line @stylistic/max-len
    this.addSql("alter table `knowledge_base_llm` change `llm_name` `llm_id` varchar(255) not null default 'Qwen2.5-72B-Instruct';");
  }

  async down(): Promise<void> {
    // eslint-disable-next-line @stylistic/max-len
    this.addSql("alter table `knowledge_base_llm` change `llm_id` `llm_name` varchar(255) not null default 'Qwen2.5-72B-Instruct';");
  }

}
