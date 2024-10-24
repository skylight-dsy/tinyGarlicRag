import { Migration } from "@mikro-orm/migrations";

export class Migration20240926073113 extends Migration {

  async up(): Promise<void> {
    // eslint-disable-next-line @stylistic/max-len
    this.addSql("create table `user_agreement` (`id` int unsigned not null auto_increment primary key, `user_id` int unsigned not null, `agreement_id` int unsigned not null, `sign_time` DATETIME(6) not null default current_timestamp(6)) default character set utf8mb4 engine = InnoDB;");
    this.addSql("alter table `user_agreement` add index `user_agreement_user_id_index`(`user_id`);");
    this.addSql("alter table `user_agreement` add index `user_agreement_agreement_id_index`(`agreement_id`);");

    // eslint-disable-next-line @stylistic/max-len
    this.addSql("alter table `user_agreement` add constraint `user_agreement_user_id_foreign` foreign key (`user_id`) references `user` (`id`) on update cascade;");
    // eslint-disable-next-line @stylistic/max-len
    this.addSql("alter table `user_agreement` add constraint `user_agreement_agreement_id_foreign` foreign key (`agreement_id`) references `agreement` (`id`) on update cascade;");
  }

  async down(): Promise<void> {
    this.addSql("drop table if exists `user_agreement`;");
  }

}
