import { Migration } from "@mikro-orm/migrations";

export class Migration20250929142530 extends Migration {

  async up(): Promise<void> {
    this.addSql("alter table `user` add `remark` varchar(255) null;");
  }

  async down(): Promise<void> {
    this.addSql("alter table `user` drop column `remark`;");
  }

}
