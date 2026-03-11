import { Migration } from "@mikro-orm/migrations";

export class Migration20260310021103 extends Migration {

  async up(): Promise<void> {
    this.addSql("alter table `model` modify `name` varchar(100) not null;");
  }

  async down(): Promise<void> {
    this.addSql("alter table `model` modify `name` varchar(10) not null;");
  }

}
