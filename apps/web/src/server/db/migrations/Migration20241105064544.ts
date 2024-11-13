import { Migration } from "@mikro-orm/migrations";

export class Migration20241105064544 extends Migration {

  async up(): Promise<void> {
    this.addSql("alter table `unsatisfactory_answer` add `is_processed` tinyint(1) not null default false;");

    this.addSql("alter table `satisfactory_question` add `is_processed` tinyint(1) not null default false;");
  }

  async down(): Promise<void> {
    this.addSql("alter table `unsatisfactory_answer` drop column `is_processed`;");

    this.addSql("alter table `satisfactory_question` drop column `is_processed`;");
  }

}
