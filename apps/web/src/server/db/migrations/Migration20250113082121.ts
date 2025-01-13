/* eslint-disable @stylistic/max-len */
import { Migration } from "@mikro-orm/migrations";

export class Migration20250113082121 extends Migration {

  async up(): Promise<void> {
    this.addSql("alter table `unsatisfactory_answer` drop foreign key `unsatisfactory_answer_knowledge_base_id_foreign`;");

    this.addSql("alter table `unanswered_question` drop foreign key `unanswered_question_knowledge_base_id_foreign`;");


    this.addSql("alter table `satisfactory_question` drop foreign key `satisfactory_question_knowledge_base_id_foreign`;");

    this.addSql("alter table `knowledge_base_user_relation` drop foreign key `knowledge_base_user_relation_knowledge_base_id_foreign`;");

    this.addSql("alter table `unsatisfactory_answer` add constraint `unsatisfactory_answer_knowledge_base_id_foreign` foreign key (`knowledge_base_id`) references `knowledge_base` (`id`) on update cascade on delete cascade;");

    this.addSql("alter table `unanswered_question` add constraint `unanswered_question_knowledge_base_id_foreign` foreign key (`knowledge_base_id`) references `knowledge_base` (`id`) on update cascade on delete cascade;");

    this.addSql("alter table `satisfactory_question` add constraint `satisfactory_question_knowledge_base_id_foreign` foreign key (`knowledge_base_id`) references `knowledge_base` (`id`) on update cascade on delete cascade;");

    this.addSql("alter table `knowledge_base_user_relation` add constraint `knowledge_base_user_relation_knowledge_base_id_foreign` foreign key (`knowledge_base_id`) references `knowledge_base` (`id`) on update cascade on delete cascade;");
  }

  async down(): Promise<void> {
    this.addSql("alter table `unsatisfactory_answer` drop foreign key `unsatisfactory_answer_knowledge_base_id_foreign`;");

    this.addSql("alter table `unanswered_question` drop foreign key `unanswered_question_knowledge_base_id_foreign`;");

    this.addSql("alter table `satisfactory_question` drop foreign key `satisfactory_question_knowledge_base_id_foreign`;");

    this.addSql("alter table `knowledge_base_user_relation` drop foreign key `knowledge_base_user_relation_knowledge_base_id_foreign`;");

    this.addSql("alter table `unsatisfactory_answer` add constraint `unsatisfactory_answer_knowledge_base_id_foreign` foreign key (`knowledge_base_id`) references `knowledge_base` (`id`) on update cascade;");

    this.addSql("alter table `unanswered_question` add constraint `unanswered_question_knowledge_base_id_foreign` foreign key (`knowledge_base_id`) references `knowledge_base` (`id`) on update cascade;");

    this.addSql("alter table `satisfactory_question` add constraint `satisfactory_question_knowledge_base_id_foreign` foreign key (`knowledge_base_id`) references `knowledge_base` (`id`) on update cascade;");

    this.addSql("alter table `knowledge_base_user_relation` add constraint `knowledge_base_user_relation_knowledge_base_id_foreign` foreign key (`knowledge_base_id`) references `knowledge_base` (`id`) on update cascade;");
  }

}
