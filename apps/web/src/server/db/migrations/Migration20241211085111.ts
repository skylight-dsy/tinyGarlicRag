import { Migration } from "@mikro-orm/migrations";

export class Migration20241211085111 extends Migration {

  async up(): Promise<void> {
    this.addSql("alter table `user_conversations` add `knowledge_base_id` int not null;");
  }

  async down(): Promise<void> {
    this.addSql("alter table `user_conversations` drop column `knowledge_base_id`;");
  }

}
