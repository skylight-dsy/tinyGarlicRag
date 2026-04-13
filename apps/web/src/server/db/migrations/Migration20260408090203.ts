import { Migration } from "@mikro-orm/migrations";

export class Migration20260408090203 extends Migration {

  async up(): Promise<void> {
    this.addSql("alter table `user_conversations` add `is_single_turn` tinyint(1) not null default false;");
  }

  async down(): Promise<void> {
    this.addSql("alter table `user_conversations` drop column `is_single_turn`;");
  }

}
