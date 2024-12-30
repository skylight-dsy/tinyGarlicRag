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
  knowledgeBaseId: z.number().min(1, "知识库 ID 不能为空"),
});

// 使用 authProcedure 创建路由
export const deleteKnowledgeBase = authProcedure
  .meta({
    openapi: {
      method: "POST",
      path: "/knowledge-base/delete",
      tags: ["knowledge-base"],
      summary: "删除知识库",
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
      throw new TRPCError({ code: "NOT_FOUND", message: "知识库未找到" });
    }

    // 1. 获取知识库和管理员关系
    if (foundUser.role !== "ADMIN") {
      const userRelation = await em.findOne(KnowledgeBaseUserRelation, {
        knowledgeBase: knowledgeBase.id,
        user: user?.id,
        isAdmin: true,
      });
      if (!userRelation) {
        throw new TRPCError({ code: "FORBIDDEN", message: "您没有权限删除此知识库" });
      }
    }



    // 2. 如果存在 knowledgeBaseId，则向远程后端发送删除知识库请求
    if (knowledgeBase.knowledgeBaseId) {
      const remoteResponse = await fetch(REMOTE_URL + "/v1/kb/rm", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          kb_id: knowledgeBase.knowledgeBaseId, // 将知识库ID传递给远程后端
          // 可以根据需要添加其他字段
        }),
      });

      // 检查远程请求是否成功
      if (!remoteResponse.ok) {
        throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "远程知识库删除失败" });
      }
    }

    // 3. 删除本地知识库及相关记录
    await em.removeAndFlush(knowledgeBase);

    return {
      status: "success",
      message: "知识库删除成功",
    };
  });
