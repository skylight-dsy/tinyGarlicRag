import { EntityManager } from "@mikro-orm/core";
import { TRPCError } from "@trpc/server";
import fetch from "node-fetch";
import { KnowledgeBase } from "src/server/db/entities/knowledgeBase";
import { authProcedure } from "src/server/trpc/procedure/base";
import { forkEntityManager } from "src/utils/get-orm";
import { z } from "zod";

// 定义输入模式
export const RetrievalTestSchema = z.object({
  knowledgeBaseId: z.number().min(1, "知识库ID不能为空"), // 前端传入的 KnowledgeBase ID
  question: z.string().min(1, "问题不能为空"), // 查询问题
  page: z.number().optional(), // 页码
  size: z.number().optional(), // 每页大小
  doc_ids: z.array(z.string()).optional(), // 可选的文档ID
  similarity_threshold: z.number().optional(), // 相似度阈值
  vector_similarity_weight: z.number().optional(), // 向量相似度权重
  top_k: z.number().optional(), // 返回的最大条目数
});

// 定义响应模式
export const RetrievalTestResponseSchema = z.object({
  status: z.string(),
  message: z.string(),
  data: z
    .object({
      chunks: z.array(
        z.object({
          chunk_id: z.string(),
          content_ltks: z.string(),
          content_with_weight: z.string(),
          doc_id: z.string(),
          docnm_kwd: z.string(),
          similarity: z.number(),
          term_similarity: z.number(),
          vector_similarity: z.number(),
        }),
      ),
      doc_aggs: z.array(
        z.object({
          count: z.number(),
          doc_id: z.string(),
          doc_name: z.string(),
        }),
      ),
      total: z.number(),
    })
    .nullable(), // 允许 data 为 null
  retcode: z.number(),
  retmsg: z.string(),
});

// 使用 authProcedure 创建路由
export const retrievalTest = authProcedure
  .meta({
    openapi: {
      method: "POST",
      path: "/knowledge-base/retrieval-test",
      tags: ["knowledge-base"],
      summary: "检索测试接口",
    },
  })
  .input(RetrievalTestSchema)
  .output(RetrievalTestResponseSchema)
  .mutation(async ({ input }) => {
    const em: EntityManager = await forkEntityManager();

    // 根据前端传入的 knowledgeBaseId 查找数据库中对应的 KnowledgeBase
    const knowledgeBase = await em.findOne(KnowledgeBase, { id: input.knowledgeBaseId });
    if (!knowledgeBase) {
      throw new TRPCError({ code: "NOT_FOUND", message: "知识库未找到" });
    }

    const remoteKnowledgeBaseId = knowledgeBase.knowledgeBaseId; // 获取远程知识库ID

    // 调用远程后端的 POST 请求，传递查询参数
    const remoteResponse = await fetch("http://10.129.227.177:7861/v1/chunk/retrieval_test", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        kb_id: remoteKnowledgeBaseId, // 使用从数据库获取的 kb_id
        question: input.question,
        page: input.page ?? 1,
        size: input.size ?? 30,
        doc_ids: input.doc_ids ?? [],
        similarity_threshold: input.similarity_threshold ?? 0.2,
        vector_similarity_weight: input.vector_similarity_weight ?? 0.3,
        top_k: input.top_k ?? 1024,
      }),
    });

    // 检查远程请求是否成功
    if (!remoteResponse.ok) {
      throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "检索测试请求失败" });
    }

    const remoteData = (await remoteResponse.json()) as {
      data?: {
        chunks: {
          chunk_id: string;
          content_ltks: string;
          content_with_weight: string;
          doc_id: string;
          docnm_kwd: string;
          similarity: number;
          term_similarity: number;
          vector_similarity: number;
        }[];
        doc_aggs: {
          count: number;
          doc_id: string;
          doc_name: string;
        }[];
        total: number;
      } | null; // data 可能为 null
      retcode: number;
      retmsg: string;
    };

    // 返回响应数据，确保 data 不为 null
    return {
      status: "success",
      message: "检索测试成功",
      data: remoteData.data ?? { chunks: [], doc_aggs: [], total: 0 },
      retcode: remoteData.retcode,
      retmsg: remoteData.retmsg,
    };
  });
import { EntityManager } from "@mikro-orm/core";
import { TRPCError } from "@trpc/server";
import fetch from "node-fetch";
import { KnowledgeBase } from "src/server/db/entities/knowledgeBase";
import { authProcedure } from "src/server/trpc/procedure/base";
import { forkEntityManager } from "src/utils/get-orm";
import { z } from "zod";

// 定义输入模式
export const RetrievalTestSchema = z.object({
  knowledgeBaseId: z.number().min(1, "知识库ID不能为空"), // 前端传入的 KnowledgeBase ID
  question: z.string().min(1, "问题不能为空"), // 查询问题
  page: z.number().optional(), // 页码
  size: z.number().optional(), // 每页大小
  doc_ids: z.array(z.string()).optional(), // 可选的文档ID
  similarity_threshold: z.number().optional(), // 相似度阈值
  vector_similarity_weight: z.number().optional(), // 向量相似度权重
  top_k: z.number().optional(), // 返回的最大条目数
});

// 定义响应模式
export const RetrievalTestResponseSchema = z.object({
  status: z.string(),
  message: z.string(),
  data: z
    .object({
      chunks: z.array(
        z.object({
          chunk_id: z.string(),
          content_ltks: z.string(),
          content_with_weight: z.string(),
          doc_id: z.string(),
          docnm_kwd: z.string(),
          similarity: z.number(),
          term_similarity: z.number(),
          vector_similarity: z.number(),
        }),
      ),
      doc_aggs: z.array(
        z.object({
          count: z.number(),
          doc_id: z.string(),
          doc_name: z.string(),
        }),
      ),
      total: z.number(),
    })
    .nullable(), // 允许 data 为 null
  retcode: z.number(),
  retmsg: z.string(),
});

// 使用 authProcedure 创建路由
export const retrievalTest = authProcedure
  .meta({
    openapi: {
      method: "POST",
      path: "/knowledge-base/retrieval-test",
      tags: ["knowledge-base"],
      summary: "检索测试接口",
    },
  })
  .input(RetrievalTestSchema)
  .output(RetrievalTestResponseSchema)
  .mutation(async ({ input }) => {
    const em: EntityManager = await forkEntityManager();

    // 根据前端传入的 knowledgeBaseId 查找数据库中对应的 KnowledgeBase
    const knowledgeBase = await em.findOne(KnowledgeBase, { id: input.knowledgeBaseId });
    if (!knowledgeBase) {
      throw new TRPCError({ code: "NOT_FOUND", message: "知识库未找到" });
    }

    const remoteKnowledgeBaseId = knowledgeBase.knowledgeBaseId; // 获取远程知识库ID

    // 调用远程后端的 POST 请求，传递查询参数
    const remoteResponse = await fetch("http://10.129.227.177:7861/v1/chunk/retrieval_test", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        kb_id: remoteKnowledgeBaseId, // 使用从数据库获取的 kb_id
        question: input.question,
        page: input.page ?? 1,
        size: input.size ?? 30,
        doc_ids: input.doc_ids ?? [],
        similarity_threshold: input.similarity_threshold ?? 0.2,
        vector_similarity_weight: input.vector_similarity_weight ?? 0.3,
        top_k: input.top_k ?? 1024,
      }),
    });

    // 检查远程请求是否成功
    if (!remoteResponse.ok) {
      throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "检索测试请求失败" });
    }

    const remoteData = (await remoteResponse.json()) as {
      data?: {
        chunks: {
          chunk_id: string;
          content_ltks: string;
          content_with_weight: string;
          doc_id: string;
          docnm_kwd: string;
          similarity: number;
          term_similarity: number;
          vector_similarity: number;
        }[];
        doc_aggs: {
          count: number;
          doc_id: string;
          doc_name: string;
        }[];
        total: number;
      } | null; // data 可能为 null
      retcode: number;
      retmsg: string;
    };

    console.log(remoteData);

    // 返回响应数据，确保 data 不为 null
    return {
      status: "success",
      message: "检索测试成功",
      data: remoteData.data ?? { chunks: [], doc_aggs: [], total: 0 },
      retcode: remoteData.retcode,
      retmsg: remoteData.retmsg,
    };
  });
