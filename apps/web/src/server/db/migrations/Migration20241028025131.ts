import { Migration } from "@mikro-orm/migrations";

export class Migration20241028025131 extends Migration {

  async up(): Promise<void> {
    this.addSql("alter table `knowledge_base` add `is_published` tinyint(1) not null default true;");
  }

  async down(): Promise<void> {
    this.addSql("alter table `knowledge_base` drop column `is_published`;");
  }

}
