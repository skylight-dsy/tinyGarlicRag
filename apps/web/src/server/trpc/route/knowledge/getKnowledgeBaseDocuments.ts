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
const COUNT_STATUS_URL = process.env.REMOTE_URL + "/v1/document/count_status";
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

interface CountStatusResponse {
  data: {
    parsed: number;
    unparsed: number;
  };
  retcode: number;
  retmsg: string;
}

// 映射排序字段到远程后端的字段名
function mapSortField(field: string): string {
  const fieldMap: Record<string, string> = {
    create_date: "create_date",
    update_date: "update_date",
    process_begin_at: "process_begin_at",
    name: "name",
    size: "size",
    progress: "progress",
  };
  return fieldMap[field] || "create_date";
}

export const getKnowledgeBaseDocuments = libraryAdminAuthProcedure
  .meta({
    openapi: {
      method: "GET",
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
      orderby: z
        .enum(["create_date", "update_date", "process_begin_at", "name", "size", "progress", "chunk_num"])
        .default("create_date"),
      desc: z.boolean().default(false), // true 表示降序，false 表示升序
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

    try {
      // ✅ 先获取文档总数和解析进度
      const countUrl = new URL(COUNT_STATUS_URL);
      countUrl.searchParams.append("kb_id", knowledgeBaseID);

      const countResponse = await fetch(countUrl.toString(), {
        method: "GET",
        headers: {
          Authorization: `Bearer ${API_KEY}`,
        },
      });

      if (!countResponse.ok) {
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "获取文档状态失败",
        });
      }

      const countData = (await countResponse.json()) as CountStatusResponse;
      const { parsed, unparsed } = countData.data;
      const totalDocs = parsed + unparsed;

      // ✅ 验证页码有效性
      const pageSize = input.page_size;
      const totalPages = Math.ceil(totalDocs / pageSize);

      if (input.page > totalPages && totalDocs > 0) {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: `页码超出范围，总共 ${totalPages} 页`,
        });
      }

      // ✅ 构建文档列表 API 请求 URL（直接传递分页和排序参数）
      const url = new URL(API_URL);
      url.searchParams.append("kb_id", knowledgeBaseID);
      url.searchParams.append("user_id", foundUser.id.toString());
      url.searchParams.append("page", input.page.toString());
      url.searchParams.append("page_size", pageSize.toString());
      url.searchParams.append("orderby", mapSortField(input.orderby));
      url.searchParams.append("desc", input.desc.toString());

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

      return {
        status: "success",
        data: data.data.docs, // ✅ 直接返回远程后端的分页数据
        total: totalDocs,
        page: input.page,
        pageSize,
        totalPages,
        parsed, // 已解析文档数
        unparsed, // 未解析文档数
        parseProgress: totalDocs > 0 ? Math.round((parsed / totalDocs) * 100) : 0, // 解析进度百分比
        orderby: input.orderby,
        desc: input.desc,
      };
    } catch (error) {
      throw new TRPCError({
        code: "INTERNAL_SERVER_ERROR",
        message: error instanceof Error ? error.message : "未知错误",
      });
    }
  });
