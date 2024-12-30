import { EntityManager } from "@mikro-orm/core";
import { TRPCError } from "@trpc/server";
import fetch from "node-fetch";
import { KnowledgeBaseUserRelation } from "src/server/db/entities/knowledgeBaseUserRelation";
import { Role, User } from "src/server/db/entities/user";
import { authProcedure } from "src/server/trpc/procedure/base";
import { forkEntityManager } from "src/utils/get-orm";
import { REMOTE_URL } from "src/utils/processEnv";
import { z } from "zod";

const DOWNLOAD_API_URL = REMOTE_URL + "/v1/document/get";
const API_KEY = "ragflow-NlYWJiYzk2YzY4NDExZWY4NjNhMDA1MD";

export const downloadKnowledgeBaseDocument = authProcedure
  .meta({
    openapi: {
      method: "GET",
      path: "/knowledge-base/download-document",
      tags: ["knowledge-base"],
      summary: "下载指定知识库中的文件",
    },
  })
  .input(
    z.object({
      kb_name: z.string().min(1, "知识库名称不能为空"),
      doc_id: z.string().min(1, "文档ID不能为空"),
    }),
  )
  .query(async ({ input, ctx: { user } }) => {
    const em: EntityManager = await forkEntityManager();

    // 验证用户是否存在
    const foundUser = await em.findOne(User, { id: user?.id });
    if (!foundUser) {
      throw new TRPCError({ code: "NOT_FOUND", message: "用户未找到" });
    }

    // 检查用户是否有权限：管理员或特定知识库的管理员
    const hasAccess =
      foundUser.role === Role.ADMIN ||
      (await em.findOne(KnowledgeBaseUserRelation, {
        user: foundUser,
        knowledgeBase: { name: input.kb_name },
        isAdmin: true,
      }));

    if (!hasAccess) {
      throw new TRPCError({ code: "FORBIDDEN", message: "无权限下载此知识库的文档" });
    }

    // 构建远程 API 的 URL
    const downloadUrl = `${DOWNLOAD_API_URL}/${input.doc_id}`;

    // 调用远程 API 下载文件
    try {
      const response = await fetch(downloadUrl, {
        method: "GET",
        headers: {
          Authorization: `Bearer ${API_KEY}`,
        },
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: `远程下载请求失败: ${errorText}`,
        });
      }

      // 获取响应的内容类型和内容
      const contentType = response.headers.get("Content-Type") || "application/octet-stream";
      const contentDisposition = response.headers.get("Content-Disposition")
       || `attachment; filename="${input.doc_id}"`;
      const buffer = await response.buffer();

      return {
        status: "success",
        content: buffer.toString("base64"), // 将内容转换为 base64 格式
        contentType,
        contentDisposition,
      };
    } catch (error) {
      throw new TRPCError({
        code: "INTERNAL_SERVER_ERROR",
        message: error instanceof Error ? error.message : "未知错误",
      });
    }
  });
