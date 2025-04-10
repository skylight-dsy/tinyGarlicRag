import { TRPCError } from "@trpc/server";
import fetch from "node-fetch";
import { libraryAdminAuthProcedure } from "src/server/trpc/procedure/base";
import { z } from "zod";

const DELETE_API_URL = process.env.REMOTE_URL + "/v1/document/rm";
const API_KEY = "ragflow-NlYWJiYzk2YzY4NDExZWY4NjNhMDA1MD";

interface ApiResponse {
  data: boolean;
  retcode: number;
  retmsg: string;
}

export const deleteKnowledgeBaseDocument = libraryAdminAuthProcedure
  .meta({
    openapi: {
      method: "POST",
      path: "/knowledge-base/delete-document",
      tags: ["knowledge-base"],
      summary: "删除指定智能体中的文件",
    },
  })
  .input(
    z.object({
      kb_name: z.string().min(1, "智能体名称不能为空"),
      doc_id: z.string().min(1, "文档ID不能为空"),
    }),
  )
  .mutation(async ({ input }) => {
    // 准备远程 API 调用的数据
    const requestData = {
      doc_id: input.doc_id,
    };

    // 调用远程 API 删除文件
    try {
      const response = await fetch(DELETE_API_URL, {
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
          message: `远程删除请求失败: ${errorText}`,
        });
      }

      // 将 response.json() 的结果断言为 ApiResponse
      const data = (await response.json()) as ApiResponse;

      if (data.retcode !== 0) {
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: `删除文档失败: ${data.retmsg}`,
        });
      }

      return {
        status: "success",
        data: data.data,
      };
    } catch (error) {
      throw new TRPCError({
        code: "INTERNAL_SERVER_ERROR",
        message: error instanceof Error ? error.message : "未知错误",
      });
    }
  });
