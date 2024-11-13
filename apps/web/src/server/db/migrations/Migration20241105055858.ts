import { Migration } from "@mikro-orm/migrations";

export class Migration20241105055858 extends Migration {

  async up(): Promise<void> {
    this.addSql("alter table `unanswered_question` add `is_processed` tinyint(1) not null default false;");
  }

  async down(): Promise<void> {
    this.addSql("alter table `unanswered_question` drop column `is_processed`;");
  }

}
