import { EntityManager } from "@mikro-orm/core";
import { TRPCError } from "@trpc/server";
import { KnowledgeBase } from "src/server/db/entities/knowledgeBase";
import { KnowledgeBaseUserRelation } from "src/server/db/entities/knowledgeBaseUserRelation";
import { Role, User } from "src/server/db/entities/user";
import { authProcedure } from "src/server/trpc/procedure/base";
import { forkEntityManager } from "src/utils/getOrm";
import { z } from "zod";

// 定义取消管理员的输入模式
export const RemoveKnowledgeBaseAdminInput = z.object({
  knowledgeBaseId: z.number().min(1),
  userId: z.number().min(1),
});

export const removeKnowledgeBaseAdmin = authProcedure
  .meta({
    openapi: {
      method: "POST",
      path: "/knowledge-base/remove-admin",
      tags: ["knowledge-base"],
      summary: "取消某用户在某智能体中的管理员权限",
    },
  })
  .input(RemoveKnowledgeBaseAdminInput)
  .mutation(async ({ input, ctx: { user } }) => {
    const em: EntityManager = await forkEntityManager();

    // 验证请求的用户是否存在
    const requestingUser = await em.findOne(User, { id: user?.id });
    if (!requestingUser) {
      throw new TRPCError({ code: "NOT_FOUND", message: "请求用户未找到" });
    }
    if (requestingUser.role !== Role.ADMIN && requestingUser.role !== Role.LIBRARY_ADMIN) {
      throw new TRPCError({ code: "FORBIDDEN", message: "权限不足" });
    }
    // 查找目标用户和智能体
    const targetUser = await em.findOne(User, { id: input.userId });
    const knowledgeBase = await em.findOne(KnowledgeBase, { id: input.knowledgeBaseId });
    if (!targetUser || !knowledgeBase) {
      throw new TRPCError({ code: "NOT_FOUND", message: "目标用户或智能体未找到" });
    }

    // 查找智能体和用户的关联关系
    const relation = await em.findOne(KnowledgeBaseUserRelation, { user: targetUser, knowledgeBase });
    if (!relation || !relation.isAdmin) {
      throw new TRPCError({ code: "BAD_REQUEST", message: "该用户不是该智能体的管理员" });
    }

    // 取消管理员权限
    relation.isAdmin = false;
    await em.persistAndFlush(relation);

    // 如果用户的角色是智能体管理员并且不再管理任何智能体，将其角色降级为普通用户
    const remainingAdminRelations = await em.count(KnowledgeBaseUserRelation, { user: targetUser, isAdmin: true });
    if (targetUser.role === Role.LIBRARY_ADMIN && remainingAdminRelations === 0) {
      targetUser.role = Role.USER;
      await em.persistAndFlush(targetUser);
    }

    return {
      status: "success",
      message: `用户 ${targetUser.name} 的管理员权限已从智能体 ${knowledgeBase.name} 中移除`,
    };
  });
