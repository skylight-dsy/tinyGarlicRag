import { Migration } from "@mikro-orm/migrations";

export class Migration20241217031643 extends Migration {

  async up(): Promise<void> {
    this.addSql("alter table `satisfactory_question` drop column `knowledge_base`;");

    this.addSql("alter table `satisfactory_question` add `knowledge_base_id` int unsigned not null;");
    // eslint-disable-next-line @stylistic/max-len
    this.addSql("alter table `satisfactory_question` add constraint `satisfactory_question_knowledge_base_id_foreign` foreign key (`knowledge_base_id`) references `knowledge_base` (`id`) on update cascade;");
    // eslint-disable-next-line @stylistic/max-len
    this.addSql("alter table `satisfactory_question` add index `satisfactory_question_knowledge_base_id_index`(`knowledge_base_id`);");
  }

  async down(): Promise<void> {
    // eslint-disable-next-line @stylistic/max-len
    this.addSql("alter table `satisfactory_question` drop foreign key `satisfactory_question_knowledge_base_id_foreign`;");

    this.addSql("alter table `satisfactory_question` drop index `satisfactory_question_knowledge_base_id_index`;");
    this.addSql("alter table `satisfactory_question` drop column `knowledge_base_id`;");

    this.addSql("alter table `satisfactory_question` add `knowledge_base` varchar(255) not null;");
  }

}
