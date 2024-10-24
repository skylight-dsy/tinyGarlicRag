import { Migration } from "@mikro-orm/migrations";

export class Migration20240926073705 extends Migration {

  async up(): Promise<void> {
    this.addSql("alter table `user_agreement` add `is_agreed` tinyint(1) not null default false;");
  }

  async down(): Promise<void> {
    this.addSql("alter table `user_agreement` drop column `is_agreed`;");
  }

}
