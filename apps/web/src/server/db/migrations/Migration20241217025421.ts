import { Migration } from "@mikro-orm/migrations";

export class Migration20241217025421 extends Migration {

  async up(): Promise<void> {
    this.addSql("alter table `unsatisfactory_answer` drop column `knowledge_base`;");

    this.addSql("alter table `unsatisfactory_answer` add `knowledge_base_id` int unsigned not null;");
    // eslint-disable-next-line @stylistic/max-len
    this.addSql("alter table `unsatisfactory_answer` add constraint `unsatisfactory_answer_knowledge_base_id_foreign` foreign key (`knowledge_base_id`) references `knowledge_base` (`id`) on update cascade;");
    // eslint-disable-next-line @stylistic/max-len
    this.addSql("alter table `unsatisfactory_answer` add index `unsatisfactory_answer_knowledge_base_id_index`(`knowledge_base_id`);");
  }

  async down(): Promise<void> {
    // eslint-disable-next-line @stylistic/max-len
    this.addSql("alter table `unsatisfactory_answer` drop foreign key `unsatisfactory_answer_knowledge_base_id_foreign`;");

    this.addSql("alter table `unsatisfactory_answer` drop index `unsatisfactory_answer_knowledge_base_id_index`;");
    this.addSql("alter table `unsatisfactory_answer` drop column `knowledge_base_id`;");

    this.addSql("alter table `unsatisfactory_answer` add `knowledge_base` varchar(255) not null;");
  }

}
