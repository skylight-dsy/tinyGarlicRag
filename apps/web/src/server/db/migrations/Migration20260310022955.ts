import { Migration } from "@mikro-orm/migrations";

export class Migration20260310022955 extends Migration {

  async up(): Promise<void> {
    this.addSql("alter table `model` modify `api_key` varchar(1000) not null;");
  }

  async down(): Promise<void> {
    this.addSql("alter table `model` modify `api_key` varchar(255) not null;");
  }

}
