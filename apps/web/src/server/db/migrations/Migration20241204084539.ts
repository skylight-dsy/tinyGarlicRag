import { Migration } from "@mikro-orm/migrations";

export class Migration20241204084539 extends Migration {

  async up(): Promise<void> {
    this.addSql("alter table `conversation_list` add `dialog_id` varchar(255) null;");
  }

  async down(): Promise<void> {
    this.addSql("alter table `conversation_list` drop column `dialog_id`;");
  }

}
