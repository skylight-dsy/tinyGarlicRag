import { EntityManager } from "@mikro-orm/core";
import { TRPCError } from "@trpc/server";
import { KnowledgeBase } from "src/server/db/entities/knowledgeBase";
import { authProcedure } from "src/server/trpc/procedure/base";
import { forkEntityManager } from "src/utils/getOrm";
import { z } from "zod";

// 定义输入模式
export const GetKnowledgeBasePermissionInput = z.object({
  knowledgeBaseId: z.number().min(1), // 智能体ID，必须大于等于1
});

// 定义输出模式
export const GetKnowledgeBasePermissionResponse = z.object({
  success: z.boolean(),
  message: z.string(),
  data: z.object({
    knowledgeBaseId: z.number(),
    permission: z.enum(["me", "team", "public"]), // 返回权限状态
  }),
});

// 查询智能体权限状态的后端函数
export const getKnowledgeBasePermission = authProcedure
  .meta({
    openapi: {
      method: "GET",
      path: "/knowledge-base/permission-status",
      tags: ["knowledge-base"],
      summary: "查询智能体的权限状态",
    },
  })
  .input(GetKnowledgeBasePermissionInput)
  .output(GetKnowledgeBasePermissionResponse)
  .query(async ({ input, ctx: { user } }) => {
    const em: EntityManager = await forkEntityManager();

    // 查找指定智能体
    const knowledgeBase = await em.findOne(KnowledgeBase, { id: input.knowledgeBaseId });
    if (!knowledgeBase) {
      throw new TRPCError({ code: "NOT_FOUND", message: "智能体未找到" });
    }

    // 检查当前用户是否有权限查看该智能体
    if (!user) {
      throw new TRPCError({ code: "UNAUTHORIZED", message: "用户未登录" });
    }

    // 返回智能体权限状态
    return {
      success: true,
      message: "智能体权限状态查询成功",
      data: {
        knowledgeBaseId: knowledgeBase.id,
        permission: knowledgeBase.permission, // 假设数据库中存储权限状态字段为 `permission`
      },
    };
  });
