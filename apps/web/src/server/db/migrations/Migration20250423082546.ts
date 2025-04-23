import { Migration } from "@mikro-orm/migrations";

export class Migration20250423082546 extends Migration {

  async up(): Promise<void> {
    this.addSql("alter table `knowledge_base` add `favorite_count` int not null default 0;");
  }

  async down(): Promise<void> {
    this.addSql("alter table `knowledge_base` drop column `favorite_count`;");
  }

}
