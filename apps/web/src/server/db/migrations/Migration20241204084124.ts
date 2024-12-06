import { Migration } from "@mikro-orm/migrations";

export class Migration20241204084124 extends Migration {

  async up(): Promise<void> {
    this.addSql("alter table `knowledge_base` add `is_private` tinyint(1) not null default false;");

    this.addSql("alter table `user` add `department` varchar(255) null;");
  }

  async down(): Promise<void> {
    this.addSql("alter table `knowledge_base` drop column `is_private`;");

    this.addSql("alter table `user` drop column `department`;");
  }

}
