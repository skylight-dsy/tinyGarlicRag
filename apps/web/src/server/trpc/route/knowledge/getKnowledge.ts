import { EntityManager } from "@mikro-orm/core";
import { TRPCError } from "@trpc/server";
import { KnowledgeBase, PublishStatus } from "src/server/db/entities/knowledgeBase";
import { KnowledgeBaseLLM } from "src/server/db/entities/knowledgeBaseLLM";
import { KnowledgeBaseUserRelation } from "src/server/db/entities/knowledgeBaseUserRelation";
import { Role, User } from "src/server/db/entities/user";
import { authProcedure } from "src/server/trpc/procedure/base";
import { overlayForEndUser } from "src/server/utils/overlayPublishedSnapshot";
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

    // 判断智能体是否可以显示
    // Phase 1 双版本语义：可见性以 publishStatus 为准，审核流是正交的。
    // 作者本人无论何种状态都可见；其他人需 publishStatus === PUBLISHED。
    // （存在 pending 审核时，端用户通过 overlayForEndUser 看到的是上一已批准版本）
    const canShowKnowledgeBase = (kb: KnowledgeBase): boolean => {
      if (kb.userId === foundUser.id) {
        return true;
      }
      if (kb.publishStatus) {
        return kb.publishStatus === PublishStatus.PUBLISHED;
      }
      // 兜底：历史数据 publishStatus 缺失时回退到 isPublished
      return kb.isPublished === true;
    };

    // 定义返回结果格式化函数：端用户视角先 overlay publishedSnapshot
    const formatKnowledgeBase = async (kbRaw: KnowledgeBase) => {
      const kb = overlayForEndUser(kbRaw, { id: foundUser.id, role: foundUser.role });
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
