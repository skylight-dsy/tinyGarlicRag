import { Migration } from "@mikro-orm/migrations";

export class Migration20241108054653 extends Migration {

  async up(): Promise<void> {
    this.addSql("alter table `conversation_list` add `remote_conversation_id` varchar(255) not null;");
  }

  async down(): Promise<void> {
    this.addSql("alter table `conversation_list` drop column `remote_conversation_id`;");
  }

}
