/* eslint-disable @stylistic/max-len */
import { Migration } from "@mikro-orm/migrations";

export class Migration20240820080647 extends Migration {

  async up(): Promise<void> {
    this.addSql("create table `user` (`id` int unsigned not null auto_increment primary key, `name` varchar(255) not null, `identity` varchar(255) not null, `role` enum('USER', 'LIBRARY_ADMIN', 'ADMIN') not null, `phone` varchar(255) not null, `email` varchar(255) not null, `delete` tinyint(1) not null default false, `create_time` DATETIME(6) not null default current_timestamp(6), `update_time` DATETIME(6) not null default current_timestamp(6)) default character set utf8mb4 engine = InnoDB;");
  }

  async down(): Promise<void> {
    this.addSql("drop table if exists `user`;");
  }

}
