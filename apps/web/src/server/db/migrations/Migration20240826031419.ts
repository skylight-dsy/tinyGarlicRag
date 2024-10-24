import { Migration } from "@mikro-orm/migrations";

export class Migration20240826031419 extends Migration {

  async up(): Promise<void> {
    // eslint-disable-next-line @stylistic/max-len
    this.addSql("create table `knowledge_base` (`id` int unsigned not null auto_increment primary key, `name` varchar(255) not null, `description` varchar(255) null, `user_id` int not null, `create_time` DATETIME(6) not null default current_timestamp(6), `update_time` DATETIME(6) not null default current_timestamp(6)) default character set utf8mb4 engine = InnoDB;");
  }

  async down(): Promise<void> {
    this.addSql("drop table if exists `knowledge_base`;");
  }

}
