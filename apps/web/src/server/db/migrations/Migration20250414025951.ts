import { Migration } from "@mikro-orm/migrations";

export class Migration20250414025951 extends Migration {

  async up(): Promise<void> {
    this.addSql("alter table `operation_log` drop foreign key `operation_log_user_id_foreign`;");

    this.addSql("alter table `operation_log` modify `user_id` int unsigned null;");
    this.addSql(
      "alter table `operation_log` add constraint `operation_log_user_id_foreign` " +
      "foreign key (`user_id`) references `user` (`id`) on update cascade on delete set null;",
    );
  }

  async down(): Promise<void> {
    this.addSql("alter table `operation_log` drop foreign key `operation_log_user_id_foreign`;");

    this.addSql("alter table `operation_log` modify `user_id` int unsigned not null;");
    this.addSql(
      "alter table `operation_log` add constraint `operation_log_user_id_foreign` " +
      "foreign key (`user_id`) references `user` (`id`) on update cascade;",
    );
  }

}
