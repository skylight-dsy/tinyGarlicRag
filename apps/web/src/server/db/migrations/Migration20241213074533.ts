import { Migration } from "@mikro-orm/migrations";

export class Migration20241213074533 extends Migration {

  async up(): Promise<void> {
    this.addSql("alter table `unsatisfactory_answer` add `original_answer` text null, add `updated_answer` text null;");
  }

  async down(): Promise<void> {
    this.addSql("alter table `unsatisfactory_answer` drop column `original_answer`;");
    this.addSql("alter table `unsatisfactory_answer` drop column `updated_answer`;");
  }

}
