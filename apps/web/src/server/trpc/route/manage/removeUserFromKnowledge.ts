import { EntityManager } from "@mikro-orm/core";
import { TRPCError } from "@trpc/server";
import { ConversationList } from "src/server/db/entities/conversationList";
import { KnowledgeBase } from "src/server/db/entities/knowledgeBase";
import { KnowledgeBaseUserRelation } from "src/server/db/entities/knowledgeBaseUserRelation";
import { User } from "src/server/db/entities/user";
import { libraryAdminAuthProcedure } from "src/server/trpc/procedure/base";
import { forkEntityManager } from "src/utils/getOrm";
import { z } from "zod";

// 定义移除用户的输入模式
export const RemoveUserFromKnowledgeBaseInput = z.object({
  knowledgeBaseId: z.number().min(1), // 智能体ID，必须大于等于1
  userId: z.union([z.number().min(1), z.array(z.number().min(1))]), // 用户ID或用户ID数组
});

// 定义移除用户的输出模式
export const RemoveUserFromKnowledgeBaseResponse = z.object({
  success: z.boolean(),
  message: z.string(),
  succeeded: z.array(z.number()), // 实际成功移除的用户ID
  failed: z.array(z.object({
    userId: z.number(),
    reason: z.string(),
  })),
});

export const removeUserFromKnowledgeBase = libraryAdminAuthProcedure
  .meta({
    openapi: {
      method: "POST",
      path: "/knowledge-base/remove-user",
      tags: ["knowledge-base"],
      summary: "从智能体中移除成员",
    },
  })
  .input(RemoveUserFromKnowledgeBaseInput)
  .output(RemoveUserFromKnowledgeBaseResponse)
  .mutation(async ({ input, ctx: { user } }) => {
    const em: EntityManager = await forkEntityManager();

    // 统一作为数组处理
    const userIds = Array.isArray(input.userId) ? input.userId : [input.userId];

    // 查找指定智能体
    const knowledgeBase = await em.findOne(KnowledgeBase, { id: input.knowledgeBaseId });
    if (!knowledgeBase) {
      throw new TRPCError({ code: "NOT_FOUND", message: "智能体未找到" });
    }

    // 查找指定用户
    const users = await em.find(User, { id: { $in: userIds } });
    const userMap = new Map(users.map((u) => [u.id, u]));

    // 查找该用户在智能体中的关系
    const relations = await em.find(KnowledgeBaseUserRelation, {
      knowledgeBase,
      user: { id: { $in: userIds } },
    });
    const relationMap = new Map(relations.map((r) => [r.user.id, r]));

    const succeeded: number[] = [];
    const failed: { userId: number; reason: string }[] = [];

    for (const userId of userIds) {
      const targetUser = userMap.get(userId);

      // 添加限制：不能移除自己
      if (userId === user?.id) {
        failed.push({ userId, reason: "不能移除自己" });
        continue;
      }

      if (!targetUser) {
        failed.push({ userId, reason: "用户不存在" });
        continue;
      }

      const relation = relationMap.get(userId);
      if (!relation) {
        failed.push({ userId, reason: "用户不是该智能体的成员" });
        continue;
      }

      if (relation.isAdmin) {
        failed.push({ userId, reason: "不能移除智能体管理员" });
        continue;
      }

      // === 新增：删除该用户与该知识库的历史对话记录 ===
      await em.nativeDelete(ConversationList, {
        knowledgeBaseId: input.knowledgeBaseId,
        userId: userId,
      });

      em.remove(relation);
      succeeded.push(userId);
    }

    await em.flush();

    // 单个用户移除失败时直接报错
    if (userIds.length === 1 && failed.length === 1) {
      throw new TRPCError({
        code: "BAD_REQUEST",
        message: failed[0].reason,
      });
    }

    return {
      success: failed.length === 0,
      message: failed.length > 0 ? "部分用户移除失败" : `成功移除 ${userIds.length} 个用户`,
      succeeded,
      failed,
    };
  });
