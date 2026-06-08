import { EntityManager } from "@mikro-orm/core";
import { AuditStatus, KnowledgeBaseAudit } from "src/server/db/entities/KnowledgeBaseAudit";

import { diffDocuments, parseSnapshot } from "./auditFields";

export async function getPendingAuditAddedDocIds(
  em: EntityManager,
  knowledgeBaseId: number,
): Promise<Set<string>> {
  const pendingAudits = await em.find(KnowledgeBaseAudit, {
    knowledgeBaseId,
    status: AuditStatus.PENDING,
  });

  const pendingDocIds = new Set<string>();

  for (const audit of pendingAudits) {
    const beforeSnapshot = parseSnapshot(audit.beforeSnapshot);
    const afterSnapshot = parseSnapshot(audit.afterSnapshot);
    const { added } = diffDocuments(beforeSnapshot?.documents, afterSnapshot?.documents);

    for (const doc of added) {
      pendingDocIds.add(doc.id);
    }
  }

  return pendingDocIds;
}
