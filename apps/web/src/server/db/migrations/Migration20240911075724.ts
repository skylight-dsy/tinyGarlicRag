import { Migration } from "@mikro-orm/migrations";

export class Migration20240911075724 extends Migration {

  async up(): Promise<void> {
    this.addSql("alter table `user_conversations` modify `answer` text not null;");
  }

  async down(): Promise<void> {
    this.addSql("alter table `user_conversations` modify `answer` varchar(255) not null;");
  }

}
