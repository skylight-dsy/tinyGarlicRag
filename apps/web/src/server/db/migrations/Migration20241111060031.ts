import { Migration } from "@mikro-orm/migrations";

export class Migration20241111060031 extends Migration {

  async up(): Promise<void> {
    this.addSql("alter table `knowledge_base` modify `cover_image` varchar(255);");
  }

  async down(): Promise<void> {
    this.addSql("alter table `knowledge_base` modify `cover_image` text;");
  }

}
