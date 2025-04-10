import { Migration } from "@mikro-orm/migrations";

export class Migration20250402023939 extends Migration {

  async up(): Promise<void> {
    this.addSql(
      "alter table `user_conversations` " +
      "add `conversation_id` varchar(255) not null, " +
      "add `think` text null, " +
      "add `think_time` int null, " +
      "add `liked` tinyint(1) null;",
    );
    this.addSql("alter table `user_conversations` modify `question` text not null;");
    this.addSql("alter table `user_conversations` add index `conversation_id_idx`(`conversation_id`);");
    this.addSql("alter table `user_conversations` add index `create_time_idx`(`create_time`);");
    this.addSql("alter table `user_conversations` add index `user_id_idx`(`user_id`);");
    this.addSql("alter table `user_conversations` add index `knowledge_base_id_idx`(`knowledge_base_id`);");
  }

  async down(): Promise<void> {
    this.addSql("alter table `user_conversations` drop index `conversation_id_idx`;");
    this.addSql("alter table `user_conversations` drop index `create_time_idx`;");
    this.addSql("alter table `user_conversations` drop index `user_id_idx`;");
    this.addSql("alter table `user_conversations` drop index `knowledge_base_id_idx`;");
    this.addSql("alter table `user_conversations` drop column `conversation_id`;");
    this.addSql("alter table `user_conversations` drop column `think`;");
    this.addSql("alter table `user_conversations` drop column `think_time`;");
    this.addSql("alter table `user_conversations` drop column `liked`;");

    this.addSql("alter table `user_conversations` modify `question` varchar(255) not null;");
  }

}
