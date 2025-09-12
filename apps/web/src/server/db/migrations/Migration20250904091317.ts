import { Migration } from "@mikro-orm/migrations";

export class Migration20250904091317 extends Migration {

  async up(): Promise<void> {
    this.addSql("alter table `user` add `title` varchar(255) null;");
  }

  async down(): Promise<void> {
    this.addSql("alter table `user` drop column `title`;");
  }

}
