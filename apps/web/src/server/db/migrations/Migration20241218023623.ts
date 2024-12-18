import { Migration } from "@mikro-orm/migrations";

export class Migration20241218023623 extends Migration {

  async up(): Promise<void> {
    this.addSql("alter table `unanswered_question` drop column `knowledge_base`;");

    this.addSql("alter table `unanswered_question` add `knowledge_base_id` int unsigned not null;");
    // eslint-disable-next-line @stylistic/max-len
    this.addSql("alter table `unanswered_question` add constraint `unanswered_question_knowledge_base_id_foreign` foreign key (`knowledge_base_id`) references `knowledge_base` (`id`) on update cascade;");
    // eslint-disable-next-line @stylistic/max-len
    this.addSql("alter table `unanswered_question` add index `unanswered_question_knowledge_base_id_index`(`knowledge_base_id`);");
  }

  async down(): Promise<void> {
    this.addSql("alter table `unanswered_question` drop foreign key `unanswered_question_knowledge_base_id_foreign`;");

    this.addSql("alter table `unanswered_question` drop index `unanswered_question_knowledge_base_id_index`;");
    this.addSql("alter table `unanswered_question` drop column `knowledge_base_id`;");

    this.addSql("alter table `unanswered_question` add `knowledge_base` varchar(255) not null;");
  }

}
