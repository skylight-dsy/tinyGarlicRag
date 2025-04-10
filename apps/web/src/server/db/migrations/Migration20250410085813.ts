import { Migration } from "@mikro-orm/migrations";

export class Migration20250410085813 extends Migration {

  async up(): Promise<void> {
    this.addSql("alter table `user_conversations` change `liked` `disliked` int null;");
  }

  async down(): Promise<void> {
    this.addSql("alter table `user_conversations` change `disliked` `liked` int null;");
  }

}
