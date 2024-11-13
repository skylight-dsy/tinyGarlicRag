import { EntityManager } from "@mikro-orm/core";
import { TRPCError } from "@trpc/server";
import { KnowledgeBase } from "src/server/db/entities/knowledgeBase";
import { KnowledgeBaseUserRelation } from "src/server/db/entities/knowledgeBaseUserRelation";
import { Role,User } from "src/server/db/entities/user";
import { authProcedure } from "src/server/trpc/procedure/base";
import { forkEntityManager } from "src/utils/get-orm";
import { z } from "zod";

// 定义设置管理员的输入模式
export const SetKnowledgeBaseAdminInput = z.object({
  knowledgeBaseId: z.number().min(1),
  userId: z.number().min(1),
});

export const setKnowledgeBaseAdmin = authProcedure
  .meta({
    openapi: {
      method: "POST",
      path: "/knowledge-base/set-admin",
      tags: ["knowledge-base"],
      summary: "设置某用户为某知识库的管理员",
    },
  })
  .input(SetKnowledgeBaseAdminInput)
  .mutation(async ({ input, ctx: { user } }) => {
    const em: EntityManager = await forkEntityManager();

    // 验证请求的用户是否存在
    const requestingUser = await em.findOne(User, { id: user?.id });
    if (!requestingUser) {
      throw new TRPCError({ code: "NOT_FOUND", message: "请求用户未找到" });
    }

    // 查找目标用户和知识库
    const targetUser = await em.findOne(User, { id: input.userId });
    const knowledgeBase = await em.findOne(KnowledgeBase, { id: input.knowledgeBaseId });
    if (!targetUser || !knowledgeBase) {
      throw new TRPCError({ code: "NOT_FOUND", message: "目标用户或知识库未找到" });
    }

    // 验证目标用户的角色并更新管理员权限
    if (targetUser.role === Role.USER) {
      targetUser.role = Role.LIBRARY_ADMIN;
      await em.persistAndFlush(targetUser);
    }

    // 查找或创建知识库与用户的关联关系
    let relation = await em.findOne(KnowledgeBaseUserRelation, { user: targetUser, knowledgeBase });
    if (!relation) {
      relation = new KnowledgeBaseUserRelation({
        user: targetUser,
        knowledgeBase,
        isAdmin: true,
      });
      em.persist(relation);
    } else {
      relation.isAdmin = true;
    }

    await em.flush();

    return {
      status: "success",
      message: `用户 ${targetUser.name} 已成功设为知识库 ${knowledgeBase.name} 的管理员`,
    };
  });
