/* eslint-disable @stylistic/max-len */
import { Migration } from "@mikro-orm/migrations";

export class Migration20251229062405 extends Migration {

  async up(): Promise<void> {
    this.addSql("alter table `knowledge_base_audit` add `knowledgeBaseId` int unsigned null, add `applicantId` int unsigned null, add `auditorId` int unsigned null;");
    this.addSql("alter table `knowledge_base_audit` modify `status` varchar(255) not null default 'pending';");
    this.addSql("alter table `knowledge_base_audit` add constraint `knowledge_base_audit_knowledgeBaseId_foreign` foreign key (`knowledgeBaseId`) references `knowledge_base` (`id`) on update cascade on delete set null;");
    this.addSql("alter table `knowledge_base_audit` add constraint `knowledge_base_audit_applicantId_foreign` foreign key (`applicantId`) references `user` (`id`) on update cascade on delete set null;");
    this.addSql("alter table `knowledge_base_audit` add constraint `knowledge_base_audit_auditorId_foreign` foreign key (`auditorId`) references `user` (`id`) on update cascade on delete set null;");
    this.addSql("alter table `knowledge_base_audit` add index `knowledge_base_audit_knowledgeBaseId_index`(`knowledgeBaseId`);");
    this.addSql("alter table `knowledge_base_audit` add index `knowledge_base_audit_applicantId_index`(`applicantId`);");
    this.addSql("alter table `knowledge_base_audit` add index `knowledge_base_audit_auditorId_index`(`auditorId`);");
  }

  async down(): Promise<void> {
    this.addSql("alter table `knowledge_base_audit` drop foreign key `knowledge_base_audit_knowledgeBaseId_foreign`;");
    this.addSql("alter table `knowledge_base_audit` drop foreign key `knowledge_base_audit_applicantId_foreign`;");
    this.addSql("alter table `knowledge_base_audit` drop foreign key `knowledge_base_audit_auditorId_foreign`;");

    this.addSql("alter table `knowledge_base_audit` drop index `knowledge_base_audit_knowledgeBaseId_index`;");
    this.addSql("alter table `knowledge_base_audit` drop index `knowledge_base_audit_applicantId_index`;");
    this.addSql("alter table `knowledge_base_audit` drop index `knowledge_base_audit_auditorId_index`;");
    this.addSql("alter table `knowledge_base_audit` drop column `knowledgeBaseId`;");
    this.addSql("alter table `knowledge_base_audit` drop column `applicantId`;");
    this.addSql("alter table `knowledge_base_audit` drop column `auditorId`;");

    this.addSql("alter table `knowledge_base_audit` modify `status` enum('pending', 'approved', 'rejected', 'cancelled') not null default 'pending';");
  }

}
