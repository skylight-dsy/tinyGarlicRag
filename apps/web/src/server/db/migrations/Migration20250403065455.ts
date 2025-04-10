import { Migration } from "@mikro-orm/migrations";

export class Migration20250403065455 extends Migration {

  async up(): Promise<void> {
    this.addSql("alter table `user_conversations` add `docs` json null;");
  }

  async down(): Promise<void> {
    this.addSql("alter table `user_conversations` drop column `docs`;");
  }

}
