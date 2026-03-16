// src/migrations/Migration20251212072901.ts
/* eslint-disable @stylistic/max-len */
import { Migration } from "@mikro-orm/migrations";

export class Migration20251212072901 extends Migration {
  async up(): Promise<void> {
    // 先检查表是否存在，如果存在则跳过创建
    const knex = this.getKnex();
    const hasTable = await knex.schema.hasTable("knowledge_base_audit");

    if (!hasTable) {
      this.addSql(`
        create table \`knowledge_base_audit\` (
          \`id\` int unsigned not null auto_increment primary key,
          \`knowledge_base_id\` int unsigned null,
          \`applicant_id\` int unsigned null,
          \`auditor_id\` int unsigned null,
          \`status\` varchar(255) not null default 'pending',
          \`audit_time\` DATETIME(6) null,
          \`reject_reason\` varchar(500) null,
          \`remark\` varchar(500) null,
          \`create_time\` DATETIME(6) not null default current_timestamp(6),
          \`update_time\` DATETIME(6) not null default current_timestamp(6)
        ) default character set utf8mb4 engine = InnoDB;
      `);

      // 添加外键
      this.addSql("alter table `knowledge_base_audit` add constraint `knowledge_base_audit_knowledge_base_id_foreign` foreign key (`knowledge_base_id`) references `knowledge_base` (`id`) on update cascade on delete set null;");
      this.addSql("alter table `knowledge_base_audit` add constraint `knowledge_base_audit_applicant_id_foreign` foreign key (`applicant_id`) references `user` (`id`) on update cascade on delete set null;");
      this.addSql("alter table `knowledge_base_audit` add constraint `knowledge_base_audit_auditor_id_foreign` foreign key (`auditor_id`) references `user` (`id`) on update cascade on delete set null;");

      // 添加索引
      this.addSql("alter table `knowledge_base_audit` add index `knowledge_base_audit_knowledge_base_id_index`(`knowledge_base_id`);");
      this.addSql("alter table `knowledge_base_audit` add index `knowledge_base_audit_applicant_id_index`(`applicant_id`);");
      this.addSql("alter table `knowledge_base_audit` add index `knowledge_base_audit_auditor_id_index`(`auditor_id`);");
    }
  }

  async down(): Promise<void> {
    this.addSql("drop table if exists `knowledge_base_audit`;");
  }
}
