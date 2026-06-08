// 端用户读 KB 时 overlay 上一已批准版本（双版本语义）。
// 作者/管理员读 KB 原值；其他角色读 publishedSnapshot 覆盖后的版本。
import { KnowledgeBase, PublishStatus } from "src/server/db/entities/knowledgeBase";
import { Role } from "src/server/db/entities/user";
import { AuditSnapshot, parseSnapshot } from "src/server/utils/auditFields";

interface CurrentUser {
  id: number;
  role: Role;
}

/**
 * Returns a *view* of the KB's audit fields suitable for the current user.
 * - Author / ADMIN see the live values (so they can edit).
 * - Everyone else sees publishedSnapshot values (so they see only approved content).
 *
 * Does **not** mutate the entity; returns a shallow copy with overlayed audit fields.
 */
export function overlayForEndUser(kb: KnowledgeBase, currentUser: CurrentUser): KnowledgeBase {
  const isAuthor = kb.userId === currentUser.id;
  const isAdmin = currentUser.role === Role.ADMIN;
  if (isAuthor || isAdmin) return kb;

  const snap: AuditSnapshot | null = parseSnapshot(kb.publishedSnapshot);
  if (!snap) return kb;

  const overlayed = Object.assign(Object.create(Object.getPrototypeOf(kb)), kb) as KnowledgeBase;
  if (snap.name !== undefined) overlayed.name = snap.name;
  if (snap.description !== undefined) overlayed.description = snap.description;
  if (snap.permission !== undefined) overlayed.permission = snap.permission as "team" | "public" | "me";
  if (snap.coverImage !== undefined) overlayed.coverImage = snap.coverImage;
  return overlayed;
}

/**
 * Phase 1 publish-visibility for end users: visible iff publishStatus === PUBLISHED.
 * Author / ADMIN视图不受此限制。
 */
export function isVisibleToEndUser(kb: KnowledgeBase, currentUser: CurrentUser): boolean {
  if (kb.userId === currentUser.id) return true;
  if (currentUser.role === Role.ADMIN) return true;
  return kb.publishStatus === PublishStatus.PUBLISHED;
}
