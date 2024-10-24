import { Migration } from "@mikro-orm/migrations";

export class Migration20240926055416 extends Migration {

  async up(): Promise<void> {
    this.addSql("alter table `agreement` add `expire_time` datetime null;");
  }

  async down(): Promise<void> {
    this.addSql("alter table `agreement` drop column `expire_time`;");
  }

}
