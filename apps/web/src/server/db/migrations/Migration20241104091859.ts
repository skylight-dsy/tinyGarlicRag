import { Migration } from "@mikro-orm/migrations";

export class Migration20241104091859 extends Migration {

  async up(): Promise<void> {
    // eslint-disable-next-line @stylistic/max-len
    this.addSql("create table `token_speed` (`id` int unsigned not null auto_increment primary key, `knowledge_base_id` int not null, `conversation_create_time` DATETIME(6) not null default current_timestamp(6), `token_generation_speed` int not null) default character set utf8mb4 engine = InnoDB;");
  }

  async down(): Promise<void> {
    this.addSql("drop table if exists `token_speed`;");
  }

}
