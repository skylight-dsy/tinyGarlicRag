import { Migration } from "@mikro-orm/migrations";

export class Migration20260317224602 extends Migration {

  async up(): Promise<void> {
    this.addSql("alter table `model` modify `name` varchar(50) not null;");

    // eslint-disable-next-line @stylistic/max-len
    this.addSql("alter table `model_usage_log` add `input_tokens` int not null default 0, add `output_tokens` int not null default 0;");
  }

  async down(): Promise<void> {
    this.addSql("alter table `model` modify `name` varchar(100) not null;");

    this.addSql("alter table `model_usage_log` drop column `input_tokens`;");
    this.addSql("alter table `model_usage_log` drop column `output_tokens`;");
  }

}
