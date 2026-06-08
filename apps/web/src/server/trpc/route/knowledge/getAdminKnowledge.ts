import { EntityManager } from "@mikro-orm/core";
import { Department } from "src/server/db/entities/department";
import { KnowledgeBase } from "src/server/db/entities/knowledgeBase";
import { AuditStatus, KnowledgeBaseAudit } from "src/server/db/entities/KnowledgeBaseAudit";
import { KnowledgeBaseUserRelation } from "src/server/db/entities/knowledgeBaseUserRelation";
import { Role, User } from "src/server/db/entities/user";
import { UserFavoriteKnowledgeBase } from "src/server/db/entities/userFavoriteKnowledgeBase";
import { libraryAdminAuthProcedure } from "src/server/trpc/procedure/base";
import { forkEntityManager } from "src/utils/getOrm";
import { z } from "zod";

// 递归获取部门全路径字符串
function getDepartmentFullName(dept?: Department): string {
  if (!dept) return "";
  const names: string[] = [];
  let current: Department | undefined = dept;
  while (current) {
    names.unshift(current.name);
    current = current.parent;
  }
  return names.join("/");
}

export const getManageableKnowledgeBases = libraryAdminAuthProcedure
  .meta({
    openapi: {
      method: "GET",
      path: "/knowledge-base/manageable",
      tags: ["knowledge-base"],
      summary: "获取用户可管理的知识库",
    },
  })
  .input(z.number().optional())
  .query(async ({ ctx: { user }, input }) => {
    const em: EntityManager = await forkEntityManager();

    // 获取用户收藏的知识库 ID 列表
    const favoriteRelations = await em.find(UserFavoriteKnowledgeBase, {
      user: { id: user.id },
    });
    const favoriteKnowledgeBaseIds = new Set(favoriteRelations.map((rel) => rel.knowledgeBase.id));

    // 获取所有审核记录，用于判断智能体的审核状态
    const allAudits = await em.find(KnowledgeBaseAudit, {}, {
      orderBy: { createTime: "DESC" }, // 按创建时间降序，确保获取最新的审核记录
    });

    // 创建一个 Map，key 是 knowledgeBaseId，value 是最新的审核状态
    const auditStatusMap = new Map<number, AuditStatus>();
    allAudits.forEach((audit) => {
      // 只保留每个智能体最新的审核记录
      if (!auditStatusMap.has(audit.knowledgeBaseId)) {
        auditStatusMap.set(audit.knowledgeBaseId, audit.status);
      }
    });

    // 计算每个 KB 的 pending 审核
    const pendingAuditMap = new Map<number, AuditStatus>();
    allAudits.forEach((audit) => {
      if (audit.status === AuditStatus.PENDING && !pendingAuditMap.has(audit.knowledgeBaseId)) {
        pendingAuditMap.set(audit.knowledgeBaseId, audit.status);
      }
    });
    const latestTerminalAuditMap = new Map<number, AuditStatus>();
    allAudits.forEach((audit) => {
      if (audit.status !== AuditStatus.PENDING && !latestTerminalAuditMap.has(audit.knowledgeBaseId)) {
        latestTerminalAuditMap.set(audit.knowledgeBaseId, audit.status);
      }
    });

    // 管理面板：作者/管理员视角应可见全部状态（包括草稿/审核中/已驳回）。
    // 这里不再以 isPublished 过滤；交由前端按 tab 自行筛选。
    const canShowKnowledgeBase = (_kb: KnowledgeBase): boolean => true;

    // 定义返回结果格式化函数
    const formatKnowledgeBase = async (kb: KnowledgeBase) => {
      const creator = await em.findOne(User, { id: kb.userId }, { populate: ["department.parent.parent.parent"]});
      const latestAuditStatus = auditStatusMap.get(kb.id) ?? null;
      const hasPending = pendingAuditMap.has(kb.id);
      const hasRejected = latestTerminalAuditMap.get(kb.id) === AuditStatus.REJECTED;

      return {
        id: kb.id,
        name: kb.name,
        description: kb.description || "无描述",
        isPublished: kb.isPublished,
        publishStatus: kb.publishStatus,
        createTime: kb.createTime,
        updateTime: kb.updateTime,
        coverImage: null,
        knowledgeBaseId: kb.knowledgeBaseId,
        isFavorite: favoriteKnowledgeBaseIds.has(kb.id),
        creator: {
          name: creator?.name || "未知",
          department: getDepartmentFullName(creator?.department) || "未知",
        },
        permission: kb.permission,
        latestAuditStatus,
        hasPendingAudit: hasPending,
        hasRejectedAudit: hasRejected,
        lastRejectReason: kb.lastRejectReason ?? null,
        lastRejectTime: kb.lastRejectTime ?? null,
      };
    };

    // 如果提供了知识库 ID，查询单个
    if (input) {
      const knowledgeBase = await em.findOne(KnowledgeBase, { id: input });
      if (knowledgeBase && canShowKnowledgeBase(knowledgeBase)) {
        const result = await formatKnowledgeBase(knowledgeBase);
        return {
          status: "success",
          data: [result],
        };
      }
      return { status: "success", data: []};
    }

    let manageableKnowledgeBases: KnowledgeBase[] = [];

    // 如果是 ADMIN，获取所有知识库
    if (user.role === Role.ADMIN) {
      manageableKnowledgeBases = await em.find(KnowledgeBase, {});
    }
    // 如果是 LIBRARY_ADMIN，获取 isAdmin = true 的关联知识库
    else if (user.role === Role.LIBRARY_ADMIN) {
      const adminRelations = await em.find(
        KnowledgeBaseUserRelation,
        { user: user.id, isAdmin: true },
        { populate: ["knowledgeBase"]},
      );
      manageableKnowledgeBases = adminRelations.map((rel) => rel.knowledgeBase);
    }

    // 管理面板：均显示全部状态，由前端 tab 控制
    const filteredKnowledgeBases = manageableKnowledgeBases.filter(canShowKnowledgeBase);

    const result = await Promise.all(filteredKnowledgeBases.map(formatKnowledgeBase));

    return {
      status: "success",
      data: result,
    };
  });
