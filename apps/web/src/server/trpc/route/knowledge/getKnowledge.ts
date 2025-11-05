import { EntityManager } from "@mikro-orm/core";
import { TRPCError } from "@trpc/server";
import { KnowledgeBase } from "src/server/db/entities/knowledgeBase";
import { KnowledgeBaseLLM } from "src/server/db/entities/knowledgeBaseLLM";
import { KnowledgeBaseUserRelation } from "src/server/db/entities/knowledgeBaseUserRelation";
import { Role, User } from "src/server/db/entities/user";
import { authProcedure } from "src/server/trpc/procedure/base";
import { forkEntityManager } from "src/utils/getOrm";
import { z } from "zod"; // 确保从 zod 库中导入 z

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
        llmId: kbLlm?.llmId ?? process.env.NEXT_PUBLIC_LLM_V3 ?? "deepseek-v3", // 只加这一行
      };
    };

    // 如果提供了智能体ID，返回对应的智能体
    if (input) {
      const knowledgeBase = await em.findOne(KnowledgeBase, { id: input });
      if (knowledgeBase) {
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

    // 如果用户是管理员，返回所有智能体
    if (foundUser.role === Role.ADMIN) {
      const allKnowledgeBases = await em.find(KnowledgeBase, {});
      const result = await Promise.all(allKnowledgeBases.map(formatKnowledgeBase));
      return {
        status: "success",
        data: result,
      };
    }

    // 如果用户是普通用户，通过 KnowledgeBaseUserRelation 获取关联的智能体
    const userRelations = await em.find(
      KnowledgeBaseUserRelation,
      { user: foundUser.id }, // 根据用户 ID 过滤
      { populate: ["knowledgeBase"]}, // 加载关联的 KnowledgeBase 实体
    );

    // 提取 KnowledgeBase 实体
    const userKnowledgeBases = userRelations.map((relation) => relation.knowledgeBase);

    const result = await Promise.all(userKnowledgeBases.map(formatKnowledgeBase));

    return {
      status: "success",
      data: result,
    };
  });
