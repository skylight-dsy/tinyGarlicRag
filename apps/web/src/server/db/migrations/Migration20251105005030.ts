import { Migration } from "@mikro-orm/migrations";

export class Migration20251105005030 extends Migration {

  async up(): Promise<void> {
    this.addSql("alter table `user` add `enabled` tinyint(1) not null default true;");
  }

  async down(): Promise<void> {
    this.addSql("alter table `user` drop column `enabled`;");
  }

}
