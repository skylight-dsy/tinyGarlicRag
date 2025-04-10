import { Migration } from "@mikro-orm/migrations";

export class Migration20250408084904 extends Migration {

  async up(): Promise<void> {
    this.addSql("alter table `user_conversations` modify `liked` int;");
  }

  async down(): Promise<void> {
    this.addSql("alter table `user_conversations` modify `liked` tinyint(1);");
  }

}
