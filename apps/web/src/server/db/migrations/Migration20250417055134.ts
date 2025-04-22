import { Migration } from "@mikro-orm/migrations";

export class Migration20250417055134 extends Migration {

  async up(): Promise<void> {
    // eslint-disable-next-line @stylistic/max-len
    this.addSql("alter table `conversation_list` add `is_direct_model_conversation` tinyint(1) not null default false;");
  }

  async down(): Promise<void> {
    this.addSql("alter table `conversation_list` drop column `is_direct_model_conversation`;");
  }

}
