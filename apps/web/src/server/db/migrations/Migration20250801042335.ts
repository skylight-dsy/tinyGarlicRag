import { Migration } from "@mikro-orm/migrations";

export class Migration20250801042335 extends Migration {

  async up(): Promise<void> {
    this.addSql("alter table `conversation_list` add `update_time` DATETIME(6) not null default current_timestamp(6);");
  }

  async down(): Promise<void> {
    this.addSql("alter table `conversation_list` drop column `update_time`;");
  }

}
