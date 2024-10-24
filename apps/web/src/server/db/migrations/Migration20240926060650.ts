import { Migration } from "@mikro-orm/migrations";

export class Migration20240926060650 extends Migration {

  async up(): Promise<void> {
    this.addSql("alter table `agreement` modify `agreement_content` longtext not null;");
  }

  async down(): Promise<void> {
    this.addSql("alter table `agreement` modify `agreement_content` varchar(255) not null;");
  }

}
