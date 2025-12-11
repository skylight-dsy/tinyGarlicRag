import { Migration } from "@mikro-orm/migrations";

export class Migration20251102010648 extends Migration {

  async up(): Promise<void> {
    // eslint-disable-next-line @stylistic/max-len
    this.addSql("create table `model_supply` (`id` int unsigned not null auto_increment primary key, `name` varchar(255) not null) default character set utf8mb4 engine = InnoDB;");

    // eslint-disable-next-line @stylistic/max-len
    this.addSql("create table `model` (`id` int unsigned not null auto_increment primary key, `model_name` varchar(255) not null, `max_context` int not null, `cover_image` longtext null, `desc` varchar(200) null, `permission_llm` tinyint(1) not null, `permission_agent` tinyint(1) not null, `permission_report` tinyint(1) not null, `api_key` varchar(255) not null, `api_url` varchar(255) not null, `token_usage` int null default 0, `create_time` DATETIME(6) not null default current_timestamp(6), `model_supply_id` int unsigned not null) default character set utf8mb4 engine = InnoDB;");
    this.addSql("alter table `model` add index `model_model_supply_id_index`(`model_supply_id`);");

    // eslint-disable-next-line @stylistic/max-len
    this.addSql("create table `model_tag` (`id` int unsigned not null auto_increment primary key, `tag_name` varchar(255) not null) default character set utf8mb4 engine = InnoDB;");

    // eslint-disable-next-line @stylistic/max-len
    this.addSql("create table `model_have_tags` (`id` int unsigned not null auto_increment primary key, `model_id` int unsigned not null, `tag_id` int unsigned not null) default character set utf8mb4 engine = InnoDB;");
    this.addSql("alter table `model_have_tags` add index `model_have_tags_model_id_index`(`model_id`);");
    this.addSql("alter table `model_have_tags` add index `model_have_tags_tag_id_index`(`tag_id`);");

    // eslint-disable-next-line @stylistic/max-len
    this.addSql("alter table `model` add constraint `model_model_supply_id_foreign` foreign key (`model_supply_id`) references `model_supply` (`id`) on update cascade;");

    // eslint-disable-next-line @stylistic/max-len
    this.addSql("alter table `model_have_tags` add constraint `model_have_tags_model_id_foreign` foreign key (`model_id`) references `model` (`id`) on update cascade;");
    // eslint-disable-next-line @stylistic/max-len
    this.addSql("alter table `model_have_tags` add constraint `model_have_tags_tag_id_foreign` foreign key (`tag_id`) references `model_tag` (`id`) on update cascade;");
  }

  async down(): Promise<void> {
    this.addSql("alter table `model` drop foreign key `model_model_supply_id_foreign`;");

    this.addSql("alter table `model_have_tags` drop foreign key `model_have_tags_model_id_foreign`;");

    this.addSql("alter table `model_have_tags` drop foreign key `model_have_tags_tag_id_foreign`;");

    this.addSql("drop table if exists `model_supply`;");

    this.addSql("drop table if exists `model`;");

    this.addSql("drop table if exists `model_tag`;");

    this.addSql("drop table if exists `model_have_tags`;");
  }

}
