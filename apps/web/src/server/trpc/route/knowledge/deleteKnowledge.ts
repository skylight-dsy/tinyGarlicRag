import { EntityManager } from "@mikro-orm/core";
import { TRPCError } from "@trpc/server";
import fetch from "node-fetch"; // 使用 fetch 发送 HTTP 请求
import { KnowledgeBase } from "src/server/db/entities/knowledgeBase";
import { KnowledgeBaseUserRelation } from "src/server/db/entities/knowledgeBaseUserRelation";
import { Role, User } from "src/server/db/entities/user";
import { authProcedure } from "src/server/trpc/procedure/base";
import { forkEntityManager } from "src/utils/get-orm";
import { REMOTE_URL } from "src/utils/processEnv";
import { z } from "zod";

// 定义输入模式
export const DeleteKnowledgeBaseSchema = z.object({
  knowledgeBaseId: z.number().min(1, "智能体 ID 不能为空"),
});

// 使用 authProcedure 创建路由
export const deleteKnowledgeBase = authProcedure
  .meta({
    openapi: {
      method: "POST",
      path: "/knowledge-base/delete",
      tags: ["knowledge-base"],
      summary: "删除智能体",
    },
  })
  .input(DeleteKnowledgeBaseSchema)
  .mutation(async ({ input, ctx: { user } }) => {
    const em: EntityManager = await forkEntityManager();

    const foundUser = await em.findOne(User, { id: user?.id });
    if (!foundUser) {
      throw new TRPCError({ code: "NOT_FOUND", message: "用户未找到" });
    }

    const knowledgeBase = await em.findOne(KnowledgeBase, { id: input.knowledgeBaseId });
    if (!knowledgeBase) {
      throw new TRPCError({ code: "NOT_FOUND", message: "智能体未找到" });
    }

    // 1. 检查权限
    if (foundUser.role !== "ADMIN") {
      const userRelation = await em.findOne(KnowledgeBaseUserRelation, {
        knowledgeBase: knowledgeBase.id,
        user: user?.id,
        isAdmin: true,
      });
      if (!userRelation) {
        throw new TRPCError({ code: "FORBIDDEN", message: "您没有权限删除此智能体" });
      }
    }

    // 2. 如果存在远程智能体 ID，发送删除请求到远程后端
    if (knowledgeBase.knowledgeBaseId) {
      const remoteResponse = await fetch(REMOTE_URL + "/v1/kb/rm", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          kb_id: knowledgeBase.knowledgeBaseId, // 远程智能体 ID
        }),
      });

      if (!remoteResponse.ok) {
        throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "远程智能体删除失败" });
      }
    }

    // 3. 手动删除与智能体相关的 KnowledgeBaseUserRelation 数据
    await em.nativeDelete(KnowledgeBaseUserRelation, { knowledgeBase: knowledgeBase.id });

    // 4. 删除本地智能体记录
    await em.removeAndFlush(knowledgeBase);

    return {
      status: "success",
      message: "智能体及其关联记录删除成功",
    };
  });
