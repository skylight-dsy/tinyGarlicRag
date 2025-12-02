import { Migration } from "@mikro-orm/migrations";

export class Migration20251112044829 extends Migration {

  async up(): Promise<void> {
    this.addSql("alter table `model` add `activate` tinyint(1) not null default true;");
  }

  async down(): Promise<void> {
    this.addSql("alter table `model` drop column `activate`;");
  }

}
