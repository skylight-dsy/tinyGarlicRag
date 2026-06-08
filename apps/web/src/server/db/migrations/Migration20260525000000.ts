import { Migration } from "@mikro-orm/migrations";

export class Migration20260525000000 extends Migration {

  async up(): Promise<void> {
    // KnowledgeBase 新增审核相关字段
    this.addSql(
      "alter table `knowledge_base` "
      + "add `publish_status` varchar(32) not null default 'draft', "
      + "add `published_snapshot` text null, "
      + "add `last_reject_reason` varchar(500) null, "
      + "add `last_reject_time` datetime null, "
      + "add `takedown_reason` varchar(500) null, "
      + "add `takedown_by` int null, "
      + "add `takedown_time` datetime null, "
      + "add `takedown_actor` varchar(16) null, "
      + "add `banned_reason` varchar(500) null, "
      + "add `banned_by` int null, "
      + "add `banned_time` datetime null;",
    );
    this.addSql("create index `idx_kb_publish_status` on `knowledge_base` (`publish_status`);");

    // 回填 publish_status：已发布 -> published；其他 -> draft
    this.addSql(
      "update `knowledge_base` set `publish_status` = case when `is_published` = 1 then 'published' else 'draft' end;",
    );

    // KnowledgeBaseAudit 新增 diff/触发原因字段
    this.addSql(
      "alter table `knowledge_base_audit` "
      + "add `trigger_reason` varchar(32) not null default 'update', "
      + "add `before_snapshot` text null, "
      + "add `after_snapshot` text null, "
      + "add `edited_after_snapshot` text null;",
    );
  }

  async down(): Promise<void> {
    this.addSql("alter table `knowledge_base_audit` "
      + "drop column `trigger_reason`, "
      + "drop column `before_snapshot`, "
      + "drop column `after_snapshot`, "
      + "drop column `edited_after_snapshot`;");
    this.addSql("drop index `idx_kb_publish_status` on `knowledge_base`;");
    this.addSql("alter table `knowledge_base` "
      + "drop column `publish_status`, "
      + "drop column `published_snapshot`, "
      + "drop column `last_reject_reason`, "
      + "drop column `last_reject_time`, "
      + "drop column `takedown_reason`, "
      + "drop column `takedown_by`, "
      + "drop column `takedown_time`, "
      + "drop column `takedown_actor`, "
      + "drop column `banned_reason`, "
      + "drop column `banned_by`, "
      + "drop column `banned_time`;");
  }

}
