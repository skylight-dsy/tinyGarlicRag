import { Migration } from "@mikro-orm/migrations";

export class Migration20251119054746 extends Migration {

  async up(): Promise<void> {
    this.addSql("alter table `model` add `user_id` int unsigned not null;");
    // eslint-disable-next-line @stylistic/max-len
    this.addSql("alter table `model` add constraint `model_user_id_foreign` foreign key (`user_id`) references `user` (`id`) on update cascade;");
    this.addSql("alter table `model` add index `model_user_id_index`(`user_id`);");
  }

  async down(): Promise<void> {
    this.addSql("alter table `model` drop foreign key `model_user_id_foreign`;");

    this.addSql("alter table `model` drop index `model_user_id_index`;");
    this.addSql("alter table `model` drop column `user_id`;");
  }

}
