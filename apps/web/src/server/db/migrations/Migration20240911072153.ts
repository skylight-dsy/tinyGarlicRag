import { Migration } from "@mikro-orm/migrations";

export class Migration20240911072153 extends Migration {

  async up(): Promise<void> {
    this.addSql("alter table `unsatisfactory_answer` modify `unsatisfactory_answer` text not null;");
  }

  async down(): Promise<void> {
    this.addSql("alter table `unsatisfactory_answer` modify `unsatisfactory_answer` varchar(255) not null;");
  }

}
