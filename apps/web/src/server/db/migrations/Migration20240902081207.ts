import { Migration } from "@mikro-orm/migrations";

export class Migration20240902081207 extends Migration {

  async up(): Promise<void> {
    this.addSql("alter table `user_question` drop column `user_feedback`;");
  }

  async down(): Promise<void> {
    this.addSql("alter table `user_question` add `user_feedback` varchar(255) not null;");
  }

}
