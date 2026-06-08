import { EntityManager } from "@mikro-orm/core";
import { TRPCError } from "@trpc/server";
import fetch from "node-fetch";
import { KnowledgeBase } from "src/server/db/entities/knowledgeBase";
import { User } from "src/server/db/entities/user";
import { libraryAdminAuthProcedure } from "src/server/trpc/procedure/base";
import { getPendingAuditAddedDocIds } from "src/server/utils/pendingDocumentAudit";
import { ParserIdType } from "src/types/Files";
import { forkEntityManager } from "src/utils/getOrm";
import { z } from "zod";

const API_URL = process.env.REMOTE_URL + "/v1/document/list";
const COUNT_STATUS_URL = process.env.REMOTE_URL + "/v1/document/count_status";
const SEARCH_DOCS_URL = process.env.REMOTE_URL + "/v1/document/search_docs"; // ✅ 新增搜索接口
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

// ✅ 新增：搜索结果响应类型
interface SearchDocsResponse {
  data: {
    docs: Document[];
    total: number;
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
      desc: z.boolean().default(false),
      query: z.string().optional(), // ✅ 新增：搜索关键词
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
    const pendingAuditDocIds = await getPendingAuditAddedDocIds(em, knowledgeBase.id);

    try {
      // ✅ 判断是否有搜索关键词
      if (input.query && input.query.trim() !== "") {
        // 调用搜索接口
        return await handleSearchDocuments(
          knowledgeBaseID,
          input.query,
          input.page,
          input.page_size,
          pendingAuditDocIds,
        );
      }

      // 否则调用列表接口
      return await handleListDocuments(
        knowledgeBaseID,
        foundUser.id,
        input.page,
        input.page_size,
        input.orderby,
        input.desc,
        pendingAuditDocIds,
      );
    } catch (error) {
      throw new TRPCError({
        code: "INTERNAL_SERVER_ERROR",
        message: error instanceof Error ? error.message : "未知错误",
      });
    }
  });

// ✅ 新增：处理搜索文档的函数
async function handleSearchDocuments(
  knowledgeBaseID: string,
  query: string,
  page: number,
  pageSize: number,
  pendingAuditDocIds: Set<string>,
) {
  const url = new URL(SEARCH_DOCS_URL);
  url.searchParams.append("kb_id", knowledgeBaseID);
  url.searchParams.append("query", query);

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
      message: `搜索文档失败: ${errorText}`,
    });
  }

  const data = (await response.json()) as SearchDocsResponse;

  if (data.retcode !== 0) {
    throw new TRPCError({
      code: "INTERNAL_SERVER_ERROR",
      message: `搜索文档失败: ${data.retmsg}`,
    });
  }

  const docs = data.data.docs || [];
  const totalDocs = data.data.total || 0;

  // ✅ 在本地进行分页（因为搜索接口可能不支持分页参数）
  const totalPages = Math.ceil(totalDocs / pageSize);

  if (page > totalPages && totalDocs > 0) {
    throw new TRPCError({
      code: "BAD_REQUEST",
      message: `页码超出范围，总共 ${totalPages} 页`,
    });
  }

  const startIndex = (page - 1) * pageSize;
  const endIndex = startIndex + pageSize;
  const paginatedDocs = docs.slice(startIndex, endIndex).map((doc) => ({
    ...doc,
    isPendingAudit: pendingAuditDocIds.has(doc.id),
  }));

  return {
    status: "success",
    data: paginatedDocs,
    total: totalDocs,
    page,
    pageSize,
    totalPages,
    parsed: 0, // 搜索结果不返回解析进度
    unparsed: 0,
    parseProgress: 0,
    isSearchResult: true, // ✅ 标记这是搜索结果
    query, // ✅ 返回搜索关键词
  };
}

// ✅ 新增：处理列表文档的函数
async function handleListDocuments(
  knowledgeBaseID: string,
  userId: number,
  page: number,
  pageSize: number,
  orderby: string,
  desc: boolean,
  pendingAuditDocIds: Set<string>,
) {
  // 先调用 /document/list 拿到真实总数与当前页文档。
  // 不再用 count_status 的 parsed+unparsed 作为 total —— 该接口对部分文档
  // （例如问答记录导入的专家答复文件）不会计入，会出现实际总数比统计值大、
  // 导致分页验证误判（BAD_REQUEST）以及上传后总数不增长的问题。
  const url = new URL(API_URL);
  url.searchParams.append("kb_id", knowledgeBaseID);
  url.searchParams.append("user_id", userId.toString());
  url.searchParams.append("page", page.toString());
  url.searchParams.append("page_size", pageSize.toString());
  url.searchParams.append("orderby", mapSortField(orderby));
  url.searchParams.append("desc", desc.toString());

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

  const totalDocs = data.data.total ?? 0;
  const totalPages = Math.ceil(totalDocs / pageSize);

  // count_status 仅用于解析进度展示，调用失败也不影响主流程
  let unparsed = 0;
  try {
    const countUrl = new URL(COUNT_STATUS_URL);
    countUrl.searchParams.append("kb_id", knowledgeBaseID);

    const countResponse = await fetch(countUrl.toString(), {
      method: "GET",
      headers: {
        Authorization: `Bearer ${API_KEY}`,
      },
    });

    if (countResponse.ok) {
      const countData = (await countResponse.json()) as CountStatusResponse;
      unparsed = countData.data?.unparsed ?? 0;
    }
  } catch {
    // 进度信息缺失不阻塞文档列表展示
  }

  // 不在 count_status 视野内的文档默认视作已解析（多为问答记录导入的专家答复文件，
  // 入库时已带 chunk，不需要再走解析流程），避免进度被低估
  const effectiveUnparsed = Math.min(unparsed, totalDocs);
  const effectiveParsed = Math.max(0, totalDocs - effectiveUnparsed);
  const parseProgress = totalDocs > 0
    ? Math.round((effectiveParsed / totalDocs) * 100)
    : 0;

  return {
    status: "success",
    data: data.data.docs.map((doc) => ({
      ...doc,
      isPendingAudit: pendingAuditDocIds.has(doc.id),
    })),
    total: totalDocs,
    page,
    pageSize,
    totalPages,
    parsed: effectiveParsed,
    unparsed: effectiveUnparsed,
    parseProgress,
    orderby,
    desc,
    isSearchResult: false, // ✅ 标记这不是搜索结果
  };
}
