import { Migration } from "@mikro-orm/migrations";

export class Migration20250102062513 extends Migration {

  async up(): Promise<void> {
    // eslint-disable-next-line @stylistic/max-len
    this.addSql("alter table `knowledge_base_llm` add `quote` tinyint(1) null, add `self_rag` tinyint(1) null, add `system_prompt` varchar(255) null, add `prologue` varchar(255) null, add `empty_response` varchar(255) null, add `parameters` json null, add `top_n` int null, add `top_k` int null, add `similarity_threshold` int null, add `vector_similarity_weight` int null;");
  }

  async down(): Promise<void> {
    this.addSql("alter table `knowledge_base_llm` drop column `quote`;");
    this.addSql("alter table `knowledge_base_llm` drop column `self_rag`;");
    this.addSql("alter table `knowledge_base_llm` drop column `system_prompt`;");
    this.addSql("alter table `knowledge_base_llm` drop column `prologue`;");
    this.addSql("alter table `knowledge_base_llm` drop column `empty_response`;");
    this.addSql("alter table `knowledge_base_llm` drop column `parameters`;");
    this.addSql("alter table `knowledge_base_llm` drop column `top_n`;");
    this.addSql("alter table `knowledge_base_llm` drop column `top_k`;");
    this.addSql("alter table `knowledge_base_llm` drop column `similarity_threshold`;");
    this.addSql("alter table `knowledge_base_llm` drop column `vector_similarity_weight`;");
  }

}
