import { Migration } from "@mikro-orm/migrations";

export class Migration20250110025302 extends Migration {

  async up(): Promise<void> {
    // eslint-disable-next-line @stylistic/max-len
    this.addSql("alter table `knowledge_base_llm` modify `top_n` float, modify `top_k` float, modify `similarity_threshold` float, modify `vector_similarity_weight` float;");
  }

  async down(): Promise<void> {
    // eslint-disable-next-line @stylistic/max-len
    this.addSql("alter table `knowledge_base_llm` modify `top_n` int, modify `top_k` int, modify `similarity_threshold` int, modify `vector_similarity_weight` int;");
  }

}
