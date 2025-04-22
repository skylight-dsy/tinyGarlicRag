import { Migration } from "@mikro-orm/migrations";

export class Migration20250417090223 extends Migration {

  async up(): Promise<void> {
    this.addSql("alter table `conversation_list` modify `knowledge_base_id` int null;");
  }

  async down(): Promise<void> {
    this.addSql("alter table `conversation_list` modify `knowledge_base_id` int not null;");
  }

}
