import { Migration } from "@mikro-orm/migrations";

export class Migration20240911033902 extends Migration {

  async up(): Promise<void> {
    this.addSql("alter table `operation_log` add `user_id` int unsigned not null;");
    // eslint-disable-next-line @stylistic/max-len
    this.addSql("alter table `operation_log` add constraint `operation_log_user_id_foreign` foreign key (`user_id`) references `user` (`id`) on update cascade;");
    this.addSql("alter table `operation_log` add index `operation_log_user_id_index`(`user_id`);");
  }

  async down(): Promise<void> {
    this.addSql("alter table `operation_log` drop foreign key `operation_log_user_id_foreign`;");

    this.addSql("alter table `operation_log` drop index `operation_log_user_id_index`;");
    this.addSql("alter table `operation_log` drop column `user_id`;");
  }

}
