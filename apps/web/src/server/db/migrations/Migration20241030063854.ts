import { Migration } from "@mikro-orm/migrations";

export class Migration20241030063854 extends Migration {

  async up(): Promise<void> {
    this.addSql("alter table `knowledge_base` add `knowledge_base_id` varchar(255) null;");
  }

  async down(): Promise<void> {
    this.addSql("alter table `knowledge_base` drop column `knowledge_base_id`;");
  }

}
