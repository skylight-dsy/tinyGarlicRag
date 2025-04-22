import { Migration } from "@mikro-orm/migrations";

export class Migration20250417062330 extends Migration {

  async up(): Promise<void> {
    this.addSql("alter table `conversation_list` add `llm_id` varchar(255) null;");
  }

  async down(): Promise<void> {
    this.addSql("alter table `conversation_list` drop column `llm_id`;");
  }

}
