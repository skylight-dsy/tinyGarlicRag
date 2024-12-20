import { Migration } from "@mikro-orm/migrations";

export class Migration20241219083729 extends Migration {

  async up(): Promise<void> {
    // eslint-disable-next-line @stylistic/max-len
    this.addSql("alter table `satisfactory_question` modify `question` longtext not null, modify `satisfactory_answer` longtext not null;");
  }

  async down(): Promise<void> {
    // eslint-disable-next-line @stylistic/max-len
    this.addSql("alter table `satisfactory_question` modify `question` varchar(255) not null, modify `satisfactory_answer` text not null;");
  }

}
