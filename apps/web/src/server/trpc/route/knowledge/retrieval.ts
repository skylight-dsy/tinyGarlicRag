import { EntityManager } from "@mikro-orm/core";
import { TRPCError } from "@trpc/server";
import fetch from "node-fetch";
import { KnowledgeBase } from "src/server/db/entities/knowledgeBase";
import { authProcedure } from "src/server/trpc/procedure/base";
import { forkEntityManager } from "src/utils/get-orm";
import { REMOTE_URL } from "src/utils/processEnv";
import { z } from "zod";

interface RemoteData {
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
  };
  retcode: number;
  retmsg: string;
}

interface ChunkDataResponse {
  data?: {
    chunk_id: string;
    content_with_weight: string;
    create_time: string;
    create_timestamp_flt: number;
    doc_id: string;
    docnm_kwd: string;
    img_id: string;
    kb_id: string[];
    page_num_int: number[];
    position_int: number[][];
    top_int: number[];
  };
  retcode: number;
  retmsg: string;
}


// 定义输入模式
export const RetrievalTestSchema = z.object({
  knowledgeBaseId: z.number().min(1, "智能体ID不能为空"),
  question: z.string().min(1, "问题不能为空"),
  page: z.number().optional(),
  size: z.number().optional(),
  doc_ids: z.array(z.string()).optional(),
  similarity_threshold: z.number().optional(),
  vector_similarity_weight: z.number().optional(),
  top_k: z.number().optional(),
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
          imageBase64: z.string().nullable(), // 新增 Base64 图片字段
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
    .nullable(),
  retcode: z.number(),
  retmsg: z.string(),
});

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

    // Step 1: 查找智能体
    const knowledgeBase = await em.findOne(KnowledgeBase, { id: input.knowledgeBaseId });
    if (!knowledgeBase) {
      throw new TRPCError({ code: "NOT_FOUND", message: "智能体未找到" });
    }

    const remoteKnowledgeBaseId = knowledgeBase.knowledgeBaseId;

    // Step 2: 调用检索测试的远程服务
    const remoteResponse = await fetch(REMOTE_URL + "/v1/chunk/retrieval_test", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        kb_id: remoteKnowledgeBaseId,
        question: input.question,
        page: input.page ?? 1,
        size: input.size ?? 30,
        doc_ids: input.doc_ids ?? [],
        similarity_threshold: input.similarity_threshold ?? 0.2,
        vector_similarity_weight: input.vector_similarity_weight ?? 0.3,
        top_k: input.top_k ?? 1024,
      }),
    });

    if (!remoteResponse.ok) {
      throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "检索测试请求失败" });
    }

    const remoteData = (await remoteResponse.json()) as RemoteData;

    // Step 3: 为每个 chunk 获取图片的 Base64 数据
    const chunksWithImages = await Promise.all(
      (remoteData.data?.chunks || []).map(async (chunk) => {
        try {
          const chunkUrl = `http://10.129.227.177:7861/v1/chunk/get?chunk_id=${encodeURIComponent(chunk.chunk_id)}`;
          const chunkResponse = await fetch(chunkUrl, {
            method: "GET",
            headers: { "Content-Type": "application/json" },
          });

          if (!chunkResponse.ok) {
            console.error(`获取 chunk ${chunk.chunk_id} 的图片失败`);
            return { ...chunk, imageBase64: null };
          }

          const chunkData = (await chunkResponse.json()) as ChunkDataResponse;
          const imageId = chunkData.data?.img_id;

          if (!imageId) {
            return { ...chunk, imageBase64: null };
          }

          const imageUrl = `http://10.129.227.177:7861/v1/document/image/${imageId}`;
          const imageResponse = await fetch(imageUrl, { method: "GET" });

          if (!imageResponse.ok) {
            console.error(`获取 imageId ${imageId} 的图片失败`);
            return { ...chunk, imageBase64: null };
          }

          const contentType = imageResponse.headers.get("Content-Type") || "";
          if (!contentType.startsWith("image")) {
            return { ...chunk, imageBase64: null };
          }

          const imageBuffer = await imageResponse.buffer();
          const imageBase64 = "data:image/png;base64," + imageBuffer.toString("base64");

          return { ...chunk, imageBase64 };
        } catch (error) {
          console.error(`获取 chunk ${chunk.chunk_id} 图片时出错:`, error);
          return { ...chunk, imageBase64: null };
        }
      }),
    );

    // 返回数据
    return {
      status: "success",
      message: "检索测试成功",
      data: {
        chunks: chunksWithImages,
        doc_aggs: remoteData.data?.doc_aggs || [],
        total: remoteData.data?.total || 0,
      },
      retcode: remoteData.retcode,
      retmsg: remoteData.retmsg,
    };
  });
