import { Migration } from "@mikro-orm/migrations";

export class Migration20260114033046 extends Migration {

  async up(): Promise<void> {
    this.addSql("alter table `model` add `name` varchar(10) not null;");
  }

  async down(): Promise<void> {
    this.addSql("alter table `model` drop column `name`;");
  }

}
