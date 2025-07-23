import { EntityManager } from "@mikro-orm/core";
import { TRPCError } from "@trpc/server";
import { KnowledgeBase } from "src/server/db/entities/knowledgeBase";
import { KnowledgeBaseUserRelation } from "src/server/db/entities/knowledgeBaseUserRelation";
import { Role,User } from "src/server/db/entities/user";
import { authProcedure } from "src/server/trpc/procedure/base";
import { forkEntityManager } from "src/utils/getOrm";
import { z } from "zod";

// 定义设置管理员的输入模式
export const SetKnowledgeBaseAdminInput = z.object({
  knowledgeBaseId: z.number().min(1),
  userId: z.union([z.number().min(1), z.array(z.number().min(1))]),
});

export const setKnowledgeBaseAdmin = authProcedure
  .meta({
    openapi: {
      method: "POST",
      path: "/knowledge-base/set-admin",
      tags: ["knowledge-base"],
      summary: "设置某用户为某智能体的管理员",
    },
  })
  .input(SetKnowledgeBaseAdminInput)
  .mutation(async ({ input, ctx: { user } }) => {
    const em: EntityManager = await forkEntityManager();

    // 统一作为数组处理
    const userIds = Array.isArray(input.userId) ? input.userId : [input.userId];

    // 验证请求的用户是否存在
    const requestingUser = await em.findOne(User, { id: user?.id });
    if (!requestingUser) {
      throw new TRPCError({ code: "NOT_FOUND", message: "请求用户未找到" });
    }

    // 检查智能体是否存在
    const knowledgeBase = await em.findOne(KnowledgeBase, { id: input.knowledgeBaseId });
    if (!knowledgeBase) {
      throw new TRPCError({ code: "NOT_FOUND", message: "智能体未找到" });
    }

    const succeeded: number[] = [];
    const failed: { userId: number; reason: string }[] = [];

    for (const userId of userIds) {
      const targetUser = await em.findOne(User, { id: userId });
      if (!targetUser) {
        failed.push({ userId, reason: "用户不存在" });
        continue;
      }

      // 更新用户角色为 LIBRARY_ADMIN（如果尚未设置）
      if (targetUser.role === Role.USER) {
        targetUser.role = Role.LIBRARY_ADMIN;
        await em.persistAndFlush(targetUser);
      }

      // 查找或创建关联关系
      let relation = await em.findOne(KnowledgeBaseUserRelation, {
        user: targetUser,
        knowledgeBase,
      });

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

      succeeded.push(userId);
    }

    await em.flush();

    return {
      success: failed.length === 0,
      message: failed.length > 0 ? "部分用户设置失败" : `成功设置 ${userIds.length} 个用户为管理员`,
      succeeded,
      failed,
    };
  });
