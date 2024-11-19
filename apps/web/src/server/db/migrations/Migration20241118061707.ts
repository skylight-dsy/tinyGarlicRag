import { Migration } from "@mikro-orm/migrations";

export class Migration20241118061707 extends Migration {

  async up(): Promise<void> {
    this.addSql("alter table `conversation_list` add `api_key` varchar(255) null;");
  }

  async down(): Promise<void> {
    this.addSql("alter table `conversation_list` drop column `api_key`;");
  }

}
