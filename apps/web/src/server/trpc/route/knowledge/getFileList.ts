import { EntityManager } from "@mikro-orm/core";
import { TRPCError } from "@trpc/server";
import fetch from "node-fetch";
import { KnowledgeBaseUserRelation } from "src/server/db/entities/knowledgeBaseUserRelation";
import { Role, User } from "src/server/db/entities/user";
import { authProcedure } from "src/server/trpc/procedure/base";
import { forkEntityManager } from "src/utils/get-orm";
import { z } from "zod";

const API_URL = "http://10.129.227.177:7861/v1/api/list_kb_docs";
const API_KEY = "ragflow-BiMzk3N2UyN2VlMjExZWY4MDI5MzQ3Mz";

interface Document {
  doc_id: string;
  doc_name: string;
}

interface ApiResponse {
  data: {
    docs: Document[];
    total: number;
  };
  retcode: number;
  retmsg: string;
}

export const getKnowledgeBaseDocuments = authProcedure
  .meta({
    openapi: {
      method: "POST",
      path: "/knowledge-base/get-documents",
      tags: ["knowledge-base"],
      summary: "获取指定知识库中的文件列表",
    },
  })
  .input(
    z.object({
      kb_name: z.string().min(1, "知识库名称不能为空"),
      page: z.number().min(1).default(1),
      page_size: z.number().min(1).default(15),
    }),
  )
  .query(async ({ input, ctx: { user } }) => {
    const em: EntityManager = await forkEntityManager();

    // 验证用户是否存在
    const foundUser = await em.findOne(User, { id: user?.id });
    if (!foundUser) {
      throw new TRPCError({ code: "NOT_FOUND", message: "用户未找到" });
    }

    // 检查用户是否是管理员或是指定知识库的管理员
    const hasAccess =
      foundUser.role === Role.ADMIN ||
      (await em.findOne(KnowledgeBaseUserRelation, {
        user: foundUser,
        knowledgeBase: { name: input.kb_name },
        isAdmin: true,
      }));

    if (!hasAccess) {
      throw new TRPCError({ code: "FORBIDDEN", message: "无权限访问此知识库" });
    }

    // 准备远程 API 调用的数据，包含 user_id
    const requestData = {
      kb_name: input.kb_name,
      page: input.page,
      page_size: input.page_size,
      user_id: foundUser.id, // 新增的 user_id 参数
    };

    // 调用远程 API 获取文件列表
    try {
      const response = await fetch(API_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${API_KEY}`,
        },
        body: JSON.stringify(requestData),
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: `远程请求失败: ${errorText}`,
        });
      }

      const data = (await response.json()) as ApiResponse;

      if (data.retcode !== 0) {
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: `获取知识库文件列表失败: ${data.retmsg}`,
        });
      }

      return {
        status: "success",
        data: data.data.docs,
        total: data.data.total,
      };
    } catch (error) {
      throw new TRPCError({
        code: "INTERNAL_SERVER_ERROR",
        message: error instanceof Error ? error.message : "未知错误",
      });
    }
  });
