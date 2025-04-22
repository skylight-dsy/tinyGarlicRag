import { Migration } from "@mikro-orm/migrations";

export class Migration20250421075112 extends Migration {

  async up(): Promise<void> {
    this.addSql("alter table `user_conversations` modify `knowledge_base_id` int unsigned null;");
  }

  async down(): Promise<void> {
    this.addSql("alter table `user_conversations` modify `knowledge_base_id` int unsigned not null;");
  }

}
