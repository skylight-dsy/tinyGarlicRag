import { Migration } from "@mikro-orm/migrations";

export class Migration20251125231635 extends Migration {

  async up(): Promise<void> {
    this.addSql("alter table `model` add `invoke_times` int null default 0;");
  }

  async down(): Promise<void> {
    this.addSql("alter table `model` drop column `invoke_times`;");
  }

}
