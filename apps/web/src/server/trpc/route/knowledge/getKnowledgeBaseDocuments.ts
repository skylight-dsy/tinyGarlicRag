import { EntityManager } from "@mikro-orm/core";
import { TRPCError } from "@trpc/server";
import fetch from "node-fetch";
import { KnowledgeBase } from "src/server/db/entities/knowledgeBase";
import { User } from "src/server/db/entities/user";
import { libraryAdminAuthProcedure } from "src/server/trpc/procedure/base";
import { ParserIdType } from "src/types/Files";
import { forkEntityManager } from "src/utils/getOrm";
import { z } from "zod";

const API_URL = process.env.REMOTE_URL + "/v1/document/list";
const API_KEY = "ragflow-NlYWJiYzk2YzY4NDExZWY4NjNhMDA1MD";

interface Document {
  chunk_num: number;
  create_date: string;
  create_time: number;
  created_by: string;
  id: string;
  kb_id: string;
  location: string;
  name: string;
  parser_config: {
    pages: any[];
    delimiter: string;
    layout_recognize: boolean;
    raptor: {
      use_raptor: boolean;
      max_token: number;
    };
  };
  parser_id: ParserIdType;
  process_begin_at: string;
  process_duation: number;
  progress: number;
  progress_msg: string;
  run: string;
  size: number;
  source_type: string;
  status: string;
  thumbnail: string;
  token_num: number;
  type: string;
  update_date: string;
  update_time: number;
}

interface ApiResponse {
  data: {
    docs: Document[];
    total: number;
  };
  retcode: number;
  retmsg: string;
}

export const getKnowledgeBaseDocuments = libraryAdminAuthProcedure
  .meta({
    openapi: {
      method: "POST",
      path: "/knowledge-base/get-documents",
      tags: ["knowledge-base"],
      summary: "获取指定智能体中的文件列表",
    },
  })
  .input(
    z.object({
      kbId: z.number().min(1, "智能体ID不能为空"),
      page: z.number().min(1).default(1),
      page_size: z.number().min(1).max(100).default(15),
    }),
  )
  .query(async ({ input, ctx: { user } }) => {
    const em: EntityManager = await forkEntityManager();

    // 验证用户是否存在
    const foundUser = await em.findOne(User, { id: user?.id });
    if (!foundUser) {
      throw new TRPCError({ code: "NOT_FOUND", message: "用户未找到" });
    }

    // 查询 KnowledgeBase 获取 knowledgeBaseId
    const knowledgeBase = await em.findOne(KnowledgeBase, { id: input.kbId });
    if (!knowledgeBase || !knowledgeBase.knowledgeBaseId) {
      throw new TRPCError({ code: "NOT_FOUND", message: "智能体未找到" });
    }
    const knowledgeBaseID = knowledgeBase.knowledgeBaseId;

    // ✅ 构建 API 请求 URL（获取所有文档数据，不分页）
    const url = new URL(API_URL);
    url.searchParams.append("kb_id", knowledgeBaseID);
    url.searchParams.append("user_id", foundUser.id.toString());
    url.searchParams.append("page", "1");
    url.searchParams.append("page_size", "100000");

    try {
      // 发送 GET 请求
      const response = await fetch(url.toString(), {
        method: "GET",
        headers: {
          Authorization: `Bearer ${API_KEY}`,
        },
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
          message: `获取智能体文件列表失败: ${data.retmsg}`,
        });
      }

      const documents = data.data.docs;

      // **按 process_begin_at 时间升序排序**
      documents.sort(
        (a, b) => new Date(a.process_begin_at).getTime() - new Date(b.process_begin_at).getTime(),
      );

      // ✅ 计算分页信息
      const totalDocs = documents.length;
      const page = input.page;
      const pageSize = input.page_size;
      const totalPages = Math.ceil(totalDocs / pageSize);

      // ✅ 验证页码有效性
      if (page > totalPages && totalDocs > 0) {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: `页码超出范围，总共 ${totalPages} 页`,
        });
      }

      // ✅ 对文档进行分页切割
      const startIndex = (page - 1) * pageSize;
      const endIndex = startIndex + pageSize;
      const paginatedDocuments = documents.slice(startIndex, endIndex);

      // **计算整体解析进度**
      const overallProgress =
        totalDocs > 0
          ? (documents.reduce((sum, doc) => sum + doc.progress * 100, 0) / (totalDocs * 100)) * 100
          : 0;

      // **新增：计算所有文件中解析完成（progress === 1）的数量**
      const completedCount = documents.filter((doc) => doc.progress === 1).length;

      return {
        status: "success",
        data: paginatedDocuments, // ✅ 返回分页后的数据
        total: totalDocs,
        page,
        pageSize,
        totalPages,
        overall_progress: Math.round(overallProgress),
        completed_count: completedCount, // 新增：已完成的文件数
      };
    } catch (error) {
      throw new TRPCError({
        code: "INTERNAL_SERVER_ERROR",
        message: error instanceof Error ? error.message : "未知错误",
      });
    }
  });
