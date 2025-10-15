import { Migration } from "@mikro-orm/migrations";

export class Migration20251014073833 extends Migration {

  async up(): Promise<void> {
    this.addSql("alter table `token_speed` modify `knowledge_base_id` int null;");
  }

  async down(): Promise<void> {
    this.addSql("alter table `token_speed` modify `knowledge_base_id` int not null;");
  }

}
