import { Migration } from "@mikro-orm/migrations";

export class Migration20241030084008 extends Migration {

  async up(): Promise<void> {
    this.addSql("alter table `knowledge_base` modify `cover_image` text;");
  }

  async down(): Promise<void> {
    this.addSql("alter table `knowledge_base` modify `cover_image` varchar(255);");
  }

}
