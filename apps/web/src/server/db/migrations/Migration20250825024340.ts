import { Migration } from "@mikro-orm/migrations";

export class Migration20250825024340 extends Migration {

  async up(): Promise<void> {
    this.addSql("alter table `unsatisfactory_answer` add `expert_answer` varchar(255) null;");

    this.addSql("alter table `unanswered_question` add `expert_answer` mediumtext null;");

    this.addSql("alter table `satisfactory_question` add `expert_answer` mediumtext null;");

    this.addSql("alter table `user_conversations` add `expert_answer` mediumtext null;");
  }

  async down(): Promise<void> {
    this.addSql("alter table `unsatisfactory_answer` drop column `expert_answer`;");

    this.addSql("alter table `unanswered_question` drop column `expert_answer`;");

    this.addSql("alter table `satisfactory_question` drop column `expert_answer`;");

    this.addSql("alter table `user_conversations` drop column `expert_answer`;");
  }

}
