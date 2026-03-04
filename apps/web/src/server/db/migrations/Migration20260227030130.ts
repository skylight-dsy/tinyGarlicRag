import { Migration } from "@mikro-orm/migrations";

export class Migration20260227030130 extends Migration {

  async up(): Promise<void> {
    // eslint-disable-next-line @stylistic/max-len
    this.addSql("alter table `report_section_file_references` add `knowledge_base_ids` json null, add `references` json null;");
  }

  async down(): Promise<void> {
    this.addSql("alter table `report_section_file_references` drop column `knowledge_base_ids`;");
    this.addSql("alter table `report_section_file_references` drop column `references`;");
  }

}
