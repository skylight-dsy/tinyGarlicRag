import { EntityManager } from "@mikro-orm/core";
import { TRPCError } from "@trpc/server";
import fetch from "node-fetch";
import { KnowledgeBase } from "src/server/db/entities/knowledgeBase";
import { User } from "src/server/db/entities/user";
import { authProcedure } from "src/server/trpc/procedure/base";
import { forkEntityManager } from "src/utils/get-orm";
import { REMOTE_URL } from "src/utils/processEnv";
import { z } from "zod";

const API_URL = REMOTE_URL + "/v1/document/list";
const API_KEY = "ragflow-NlYWJiYzk2YzY4NDExZWY4NjNhMDA1MD";

type ParserIdType =
  | "naive"
  | "one"
  | "book"
  | "laws"
  | "paper"
  | "qa"
  | "resume"
  | "presentation"
  | "manual";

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

export const getKnowledgeBaseDocuments = authProcedure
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

    // 查询 KnowledgeBase 获取 knowledgeBaseId
    const knowledgeBase = await em.findOne(KnowledgeBase, { id: input.kbId });
    if (!knowledgeBase || !knowledgeBase.knowledgeBaseId) {
      throw new TRPCError({ code: "NOT_FOUND", message: "智能体未找到" });
    }
    const knowledgeBaseID = knowledgeBase.knowledgeBaseId;

    // 构建 API 请求 URL（获取所有文档数据，不分页）
    const url = new URL(API_URL);
    url.searchParams.append("kb_id", knowledgeBaseID);
    url.searchParams.append("user_id", foundUser.id.toString());
    url.searchParams.append("page","1");
    url.searchParams.append("page_size","100000");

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

      console.log("=====");
      console.log(documents.length);

      // **按 process_begin_at 时间升序排序**
      documents.sort(
        (a, b) => new Date(a.process_begin_at).getTime() - new Date(b.process_begin_at).getTime(),
      );

      // **计算整体解析进度**
      const totalDocs = documents.length;
      const overallProgress =
        totalDocs > 0
          ? (documents.reduce((sum, doc) => sum + doc.progress * 100, 0) / (totalDocs * 100)) * 100
          : 0;

      return {
        status: "success",
        data: documents, // **前端自己分页**
        total: totalDocs,
        overall_progress: Math.round(overallProgress),
      };
    } catch (error) {
      throw new TRPCError({
        code: "INTERNAL_SERVER_ERROR",
        message: error instanceof Error ? error.message : "未知错误",
      });
    }
  });
