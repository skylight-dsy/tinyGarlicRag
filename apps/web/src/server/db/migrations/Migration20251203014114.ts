import { Migration } from "@mikro-orm/migrations";

export class Migration20251203014114 extends Migration {

  async up(): Promise<void> {
    this.addSql("alter table `conversation_list` add `is_favorite` tinyint(1) not null default false;");
  }

  async down(): Promise<void> {
    this.addSql("alter table `conversation_list` drop column `is_favorite`;");
  }

}
