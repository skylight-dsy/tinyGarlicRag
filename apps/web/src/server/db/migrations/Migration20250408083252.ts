/* eslint-disable @stylistic/max-len */
import { Migration } from "@mikro-orm/migrations";

export class Migration20250408083252 extends Migration {

  async up(): Promise<void> {

    this.addSql("alter table `unsatisfactory_answer` drop foreign key `unsatisfactory_answer_knowledge_base_id_foreign`;");

    this.addSql("alter table `unsatisfactory_answer` drop index `unsatisfactory_answer_knowledge_base_id_index`;");
    this.addSql("alter table `unsatisfactory_answer` drop column `question`;");
    this.addSql("alter table `unsatisfactory_answer` drop column `unsatisfactory_answer`;");
    this.addSql("alter table `unsatisfactory_answer` drop column `original_answer`;");
    this.addSql("alter table `unsatisfactory_answer` drop column `updated_answer`;");

    this.addSql("alter table `unsatisfactory_answer` change `knowledge_base_id` `user_conversation_id` int unsigned not null;");
    this.addSql("alter table `unsatisfactory_answer` add constraint `unsatisfactory_answer_user_conversation_id_foreign` foreign key (`user_conversation_id`) references `user_conversations` (`id`) on update cascade on delete cascade;");
    this.addSql("alter table `unsatisfactory_answer` add index `unsatisfactory_answer_user_conversation_id_index`(`user_conversation_id`);");
  }

  async down(): Promise<void> {
    this.addSql("alter table `unsatisfactory_answer` drop foreign key `unsatisfactory_answer_user_conversation_id_foreign`;");

    this.addSql("alter table `unsatisfactory_answer` drop index `unsatisfactory_answer_user_conversation_id_index`;");

    this.addSql("alter table `unsatisfactory_answer` add `question` varchar(255) not null, add `unsatisfactory_answer` text not null, add `original_answer` text null, add `updated_answer` text null;");
    this.addSql("alter table `unsatisfactory_answer` change `user_conversation_id` `knowledge_base_id` int unsigned not null;");
    this.addSql("alter table `unsatisfactory_answer` add constraint `unsatisfactory_answer_knowledge_base_id_foreign` foreign key (`knowledge_base_id`) references `knowledge_base` (`id`) on update cascade on delete cascade;");
    this.addSql("alter table `unsatisfactory_answer` add index `unsatisfactory_answer_knowledge_base_id_index`(`knowledge_base_id`);");
  }

}
