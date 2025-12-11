import { Migration } from "@mikro-orm/migrations";

export class Migration20251203054744 extends Migration {

  async up(): Promise<void> {
    // eslint-disable-next-line @stylistic/max-len
    this.addSql("create table `model_usage_log` (`id` int unsigned not null auto_increment primary key, `model_id` int unsigned not null, `date` date not null, `token_usage` int not null default 0, `invoke_times` int not null default 0, `create_time` DATETIME(6) not null default current_timestamp(6)) default character set utf8mb4 engine = InnoDB;");
    this.addSql("alter table `model_usage_log` add index `model_usage_log_model_id_index`(`model_id`);");
    this.addSql("alter table `model_usage_log` add unique index `unique_model_date`(`model_id`, `date`);");

    // eslint-disable-next-line @stylistic/max-len
    this.addSql("alter table `model_usage_log` add constraint `model_usage_log_model_id_foreign` foreign key (`model_id`) references `model` (`id`) on update cascade;");
  }

  async down(): Promise<void> {
    this.addSql("drop table if exists `model_usage_log`;");
  }

}
