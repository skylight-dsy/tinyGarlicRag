import { EntityManager } from "@mikro-orm/core";
import { TRPCError } from "@trpc/server";
import { KnowledgeBase } from "src/server/db/entities/knowledgeBase";
import { AuditStatus, KnowledgeBaseAudit } from "src/server/db/entities/KnowledgeBaseAudit";
import { KnowledgeBaseLLM } from "src/server/db/entities/knowledgeBaseLLM";
import { KnowledgeBaseUserRelation } from "src/server/db/entities/knowledgeBaseUserRelation";
import { Role, User } from "src/server/db/entities/user";
import { authProcedure } from "src/server/trpc/procedure/base";
import { forkEntityManager } from "src/utils/getOrm";
import { z } from "zod";

// 定义函数来获取智能体
export const getKnowledgeBases = authProcedure
  .meta({
    openapi: {
      method: "GET",
      path: "/knowledge-base/get",
      tags: ["knowledge-base"],
      summary: "获取现有智能体",
    },
  })
  .input(z.number().optional())
  .query(async ({ ctx: { user }, input }) => {
    const em: EntityManager = await forkEntityManager();

    // 验证用户是否存在
    const foundUser = await em.findOne(User, { id: user?.id });
    if (!foundUser) {
      throw new TRPCError({ code: "NOT_FOUND", message: "用户未找到" });
    }

    // 获取所有审核记录，用于判断智能体的审核状态
    const allAudits = await em.find(KnowledgeBaseAudit, {}, {
      orderBy: { createTime: "DESC" },
    });

    // 创建一个 Map，key 是 knowledgeBaseId，value 是最新的审核状态
    const auditStatusMap = new Map<number, AuditStatus>();
    allAudits.forEach((audit) => {
      if (!auditStatusMap.has(audit.knowledgeBaseId)) {
        auditStatusMap.set(audit.knowledgeBaseId, audit.status);
      }
    });

    // 判断智能体是否可以显示
    const canShowKnowledgeBase = (kb: KnowledgeBase): boolean => {
      const auditStatus = auditStatusMap.get(kb.id);

      // 没有审核记录（管理员直接创建的），检查是否已发布
      if (!auditStatus) {
        return kb.isPublished === true;
      }

      // 有审核记录，必须是审核通过且已发布
      if (auditStatus === AuditStatus.APPROVED && kb.isPublished === true) {
        return true;
      }

      // 其他情况不显示
      return false;
    };

    // 定义返回结果格式化函数
    const formatKnowledgeBase = async (kb: KnowledgeBase) => {
      const creator = await em.findOne(User, { id: kb.userId }, { populate: ["department"]});
      const kbLlm = await em.findOne(KnowledgeBaseLLM, { knowledgeBase: kb.id });
      return {
        id: kb.id,
        name: kb.name,
        description: kb.description || "无描述",
        isPublished: kb.isPublished,
        createTime: kb.createTime,
        coverImage: kb.coverImage || null,
        creator: {
          name: creator?.name || "未知",
          department: creator?.department?.path || "未知",
        },
        permission: kb.permission,
        llmId: kbLlm?.llmId ?? process.env.NEXT_PUBLIC_LLM_V3 ?? "deepseek-v3",
      };
    };

    // 如果提供了智能体ID，返回对应的智能体
    if (input) {
      const knowledgeBase = await em.findOne(KnowledgeBase, { id: input });
      if (knowledgeBase && canShowKnowledgeBase(knowledgeBase)) {
        const result = await formatKnowledgeBase(knowledgeBase);
        return {
          status: "success",
          data: [result],
        };
      } else {
        return {
          status: "success",
          data: [],
        };
      }
    }

    let knowledgeBases: KnowledgeBase[] = [];

    // 如果用户是管理员，获取所有智能体
    if (foundUser.role === Role.ADMIN) {
      knowledgeBases = await em.find(KnowledgeBase, {});
    }
    // 如果用户是普通用户或智能体管理员，通过 KnowledgeBaseUserRelation 获取关联的智能体
    else {
      const userRelations = await em.find(
        KnowledgeBaseUserRelation,
        { user: foundUser.id },
        { populate: ["knowledgeBase"]},
      );
      knowledgeBases = userRelations.map((relation) => relation.knowledgeBase);
    }

    // 过滤掉审核中和审核未通过的智能体
    const filteredKnowledgeBases = knowledgeBases.filter(canShowKnowledgeBase);

    const result = await Promise.all(filteredKnowledgeBases.map(formatKnowledgeBase));

    return {
      status: "success",
      data: result,
    };
  });
