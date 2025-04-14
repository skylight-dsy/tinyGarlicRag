import { Migration } from "@mikro-orm/migrations";

export class Migration20250414031432 extends Migration {

  async up(): Promise<void> {
    this.addSql("alter table `knowledge_base` drop column `is_private`;");

    this.addSql("alter table `knowledge_base` add `permission` varchar(255) not null default 'team';");
  }

  async down(): Promise<void> {
    this.addSql("alter table `knowledge_base` drop column `permission`;");

    this.addSql("alter table `knowledge_base` add `is_private` tinyint(1) not null default false;");
  }

}
