/* eslint-disable @stylistic/comma-dangle */
/* eslint-disable @stylistic/max-len */
import { Migration } from "@mikro-orm/migrations";

export class Migration20260310220051 extends Migration {
  async up(): Promise<void> {
    this.addSql(
      "alter table `model` add `health_check_interval` int null default 60, add `last_health_check` DATETIME(6) null, add `health_status` varchar(20) not null default 'unknown';"
    );
  }

  async down(): Promise<void> {
    this.addSql("alter table `model` drop column `health_check_interval`;");
    this.addSql("alter table `model` drop column `last_health_check`;");
    this.addSql("alter table `model` drop column `health_status`;");
  }
}
