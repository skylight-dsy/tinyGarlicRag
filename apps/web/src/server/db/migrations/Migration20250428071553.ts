import { Migration } from "@mikro-orm/migrations";

export class Migration20250428071553 extends Migration {

  async up(): Promise<void> {
    this.addSql("alter table `user_conversations` add `file_names` json null;");
  }

  async down(): Promise<void> {
    this.addSql("alter table `user_conversations` drop column `file_names`;");
  }

}
