import { TRPCError } from "@trpc/server";
import fetch from "node-fetch";
import { authProcedure } from "src/server/trpc/procedure/base";
import { z } from "zod";

interface RemoteData {
  data?: {
    doc_aggs?: any[];
    total?: number;
    chunks?: {
      available_int: string | number; // ✅ 允许字符串或数字
      doc_id: string;
      chunk_id: string;
      content_ltks: string;
      content_with_weight: string;
      docnm_kwd: string;
      similarity: number;
      term_similarity: number;
      vector_similarity: number;
    }[];
  };
  retcode: number;
  retmsg: string;
}

// 输入模式
export const GetDocChunksSchema = z.object({
  docId: z.string().min(1, "文档 ID 不能为空"),
  page: z.number().min(1).default(1), // 页码，默认为 1
  size: z.number().min(1).max(100).default(10), // 每页大小，默认为 10，最大值为 100
});

// 输出模式
export const GetDocChunksResponseSchema = z.object({
  data: z.object({
    chunks: z.array(
      z.object({
        available_int: z.number(),
        doc_id: z.string(),
        chunk_id: z.string(),
        content_ltks: z.string().optional(),
        content_with_weight: z.string(),
        docnm_kwd: z.string(),
        similarity: z.number().optional(),
        term_similarity: z.number().optional(),
        vector_similarity: z.number().optional(),
        imageBase64: z.string().nullable(),
      }),
    ),
    doc_aggs: z.array(z.any()).optional(),
    total: z.number().optional(), // 总记录数
  }),
});

export const getDocChunksWithImages = authProcedure
  .meta({
    openapi: {
      method: "GET",
      path: "/chunk/get_chunks_with_images",
      tags: ["chunk"],
      summary: "获取文档的所有 Chunks 并包含 Base64 转换的图像",
    },
  })
  .input(GetDocChunksSchema)
  .output(GetDocChunksResponseSchema)
  .query(async ({ input, ctx: { user } }) => {
    if (!user) {
      throw new TRPCError({ code: "UNAUTHORIZED", message: "用户未登录" });
    }

    const { docId, page, size } = input;

    // Step 1: 获取 chunk 列表
    const chunkListUrl = process.env.REMOTE_URL + "/v1/chunk/list";
    const chunkListResponse = await fetch(chunkListUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ doc_id: docId, page, size }),
    });

    if (!chunkListResponse.ok) {
      const errorText = await chunkListResponse.text();
      throw new TRPCError({
        code: "INTERNAL_SERVER_ERROR",
        message: `获取 Chunks 列表失败: ${errorText}`,
      });
    }

    const remoteData = (await chunkListResponse.json()) as RemoteData;

    if (remoteData.retcode !== 0 || !remoteData.data?.chunks) {
      throw new TRPCError({
        code: "INTERNAL_SERVER_ERROR",
        message: `远程服务返回错误: ${remoteData.retmsg}`,
      });
    }

    const chunks = remoteData.data.chunks;

    // Step 2: 获取每个 chunk 对应的图像并转换为 Base64
    const chunksWithImages = await Promise.all(
      chunks.map(async (chunk: any) => {
        try {
          const imageId = chunk.img_id;
          let imageBase64: string | null = null;

          if (imageId) {
            const imageUrl = `${process.env.REMOTE_URL}/v1/document/image/${imageId}`;

            const imageResponse = await fetch(imageUrl, { method: "GET" });

            if (imageResponse.ok && imageResponse.headers.get("Content-Type")?.startsWith("image")) {
              const imageBuffer = await imageResponse.buffer();
              imageBase64 = imageBuffer.toString("base64");
            }
          }

          return {
            ...chunk,
            // ✅ 将 available_int 转换为数字
            available_int: typeof chunk.available_int === "string"
              ? parseInt(chunk.available_int, 10)
              : chunk.available_int,
            imageBase64,
          };
        } catch (err) {
          console.error(`Failed to process chunk ID ${chunk.chunk_id}:`, err);
          return {
            ...chunk,
            // ✅ 确保返回数字类型
            available_int: typeof chunk.available_int === "string"
              ? parseInt(chunk.available_int, 10)
              : chunk.available_int,
            imageBase64: null,
          };
        }
      }),
    );

    // Step 3: 返回分页后的数据
    return {
      data: {
        chunks: chunksWithImages,
        doc_aggs: remoteData.data?.doc_aggs || [],
        total: remoteData.data?.total || 0, // 总记录数
      },
    };
  });
