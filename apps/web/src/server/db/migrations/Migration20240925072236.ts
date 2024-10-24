import { Migration } from "@mikro-orm/migrations";

export class Migration20240925072236 extends Migration {

  async up(): Promise<void> {
    // eslint-disable-next-line @stylistic/max-len
    this.addSql("create table `agreement` (`id` int unsigned not null auto_increment primary key, `user_id` int unsigned not null, `agreement_content` varchar(255) not null, `name` varchar(255) not null, `create_time` DATETIME(6) not null default current_timestamp(6)) default character set utf8mb4 engine = InnoDB;");
    this.addSql("alter table `agreement` add index `agreement_user_id_index`(`user_id`);");

    // eslint-disable-next-line @stylistic/max-len
    this.addSql("alter table `agreement` add constraint `agreement_user_id_foreign` foreign key (`user_id`) references `user` (`id`) on update cascade;");

    this.addSql("alter table `knowledge_base` add `cover_image` varchar(255) null;");
  }

  async down(): Promise<void> {
    this.addSql("drop table if exists `agreement`;");

    this.addSql("alter table `knowledge_base` drop column `cover_image`;");
  }

}
