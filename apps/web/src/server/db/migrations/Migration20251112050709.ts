import { Migration } from "@mikro-orm/migrations";

export class Migration20251112050709 extends Migration {

  async up(): Promise<void> {
    this.addSql("alter table `model` add `is_deleted` tinyint(1) not null default false;");
  }

  async down(): Promise<void> {
    this.addSql("alter table `model` drop column `is_deleted`;");
  }

}
