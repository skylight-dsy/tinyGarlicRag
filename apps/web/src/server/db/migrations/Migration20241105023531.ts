import { Migration } from "@mikro-orm/migrations";

export class Migration20241105023531 extends Migration {

  async up(): Promise<void> {
    // eslint-disable-next-line @stylistic/max-len
    this.addSql("create table `unanswered_question` (`id` int unsigned not null auto_increment primary key, `user_id` int unsigned not null, `question` varchar(255) not null, `knowledge_base` varchar(255) not null, `created_at` DATETIME(6) not null default current_timestamp(6)) default character set utf8mb4 engine = InnoDB;");
    this.addSql("alter table `unanswered_question` add index `unanswered_question_user_id_index`(`user_id`);");

    // eslint-disable-next-line @stylistic/max-len
    this.addSql("alter table `unanswered_question` add constraint `unanswered_question_user_id_foreign` foreign key (`user_id`) references `user` (`id`) on update cascade;");
  }

  async down(): Promise<void> {
    this.addSql("drop table if exists `unanswered_question`;");
  }

}
