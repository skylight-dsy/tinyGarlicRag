import { Migration } from "@mikro-orm/migrations";

export class Migration20250110060147 extends Migration {

  async up(): Promise<void> {
    // eslint-disable-next-line @stylistic/max-len
    this.addSql("alter table `knowledge_base_llm` add `use_raptor` tinyint(1) null, add `prompt` varchar(255) null, add `max_token` float null, add `threshold` float null, add `max_cluster` int null, add `random_seed` int null, add `embd_id` varchar(255) null, add `parser_id` varchar(255) null;");
  }

  async down(): Promise<void> {
    this.addSql("alter table `knowledge_base_llm` drop column `use_raptor`;");
    this.addSql("alter table `knowledge_base_llm` drop column `prompt`;");
    this.addSql("alter table `knowledge_base_llm` drop column `max_token`;");
    this.addSql("alter table `knowledge_base_llm` drop column `threshold`;");
    this.addSql("alter table `knowledge_base_llm` drop column `max_cluster`;");
    this.addSql("alter table `knowledge_base_llm` drop column `random_seed`;");
    this.addSql("alter table `knowledge_base_llm` drop column `embd_id`;");
    this.addSql("alter table `knowledge_base_llm` drop column `parser_id`;");
  }

}
