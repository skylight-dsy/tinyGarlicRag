import { Migration } from "@mikro-orm/migrations";

export class Migration20250910070941 extends Migration {

  async up(): Promise<void> {
    this.addSql("alter table `user` modify `phone` varchar(255) null, modify `email` varchar(255) null;");
  }

  async down(): Promise<void> {
    this.addSql("alter table `user` modify `phone` varchar(255) not null, modify `email` varchar(255) not null;");
  }

}
