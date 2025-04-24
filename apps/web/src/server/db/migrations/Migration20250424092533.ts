import { Migration } from "@mikro-orm/migrations";

export class Migration20250424092533 extends Migration {

  async up(): Promise<void> {
    this.addSql("alter table `operation_log` modify `input` text not null;");
  }

  
  async down(): Promise<void> {
    this.addSql("alter table `operation_log` modify `input` varchar(255) not null;");
  }

}
