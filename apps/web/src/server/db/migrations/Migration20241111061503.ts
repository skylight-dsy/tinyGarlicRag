import { Migration } from "@mikro-orm/migrations";

export class Migration20241111061503 extends Migration {

  async up(): Promise<void> {
    this.addSql("alter table `knowledge_base` modify `cover_image` longtext;");
  }

  async down(): Promise<void> {
    this.addSql("alter table `knowledge_base` modify `cover_image` text;");
  }

}
