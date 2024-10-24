import { Migration } from "@mikro-orm/migrations";

export class Migration20240926065712 extends Migration {

  async up(): Promise<void> {
    this.addSql("alter table `agreement` add `is_active` tinyint(1) not null default false;");
  }

  async down(): Promise<void> {
    this.addSql("alter table `agreement` drop column `is_active`;");
  }

}
