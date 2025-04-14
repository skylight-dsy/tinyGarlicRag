import { TRPCError } from "@trpc/server";
import fetch from "node-fetch";
import { authProcedure } from "src/server/trpc/procedure/base";
import { z } from "zod";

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


export const GetChunkImageSchema = z.object({
  chunkId: z.string().min(1, "Chunk ID 不能为空"),
});

export const GetChunkImageResponseSchema = z.object({
  contentType: z.string(),
  imageBase64: z.string(), // 使用 base64 字符串替换 Buffer 类型
});

export const getChunkImage = authProcedure
  .meta({
    openapi: {
      method: "GET",
      path: "/chunk/get_chunk_image",
      tags: ["chunk"],
      summary: "根据 Chunk ID 获取图像",
    },
  })
  .input(GetChunkImageSchema)
  .output(GetChunkImageResponseSchema)
  .query(async ({ input, ctx: { user } }) => {
    if (!user) {
      throw new TRPCError({ code: "UNAUTHORIZED", message: "用户未登录" });
    }

    const { chunkId } = input;

    const chunkUrl = `${process.env.REMOTE_URL}/v1/chunk/get?chunk_id=${encodeURIComponent(chunkId)}`;
    const chunkResponse = await fetch(chunkUrl, {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
      },
    });

    if (!chunkResponse.ok) {
      const errorText = await chunkResponse.text();
      throw new TRPCError({
        code: "INTERNAL_SERVER_ERROR",
        message: `获取 Image ID 失败: ${errorText}`,
      });
    }

    const chunkData = (await chunkResponse.json()) as ChunkDataResponse;

    console.log(chunkData);

    if (chunkData.retcode !== 0 || !chunkData.data?.img_id) {
      throw new TRPCError({
        code: "INTERNAL_SERVER_ERROR",
        message: `远程服务返回错误: ${chunkData.retmsg}`,
      });
    }

    const imageId = chunkData.data.img_id;
    const imageUrl = `${process.env.REMOTE_URL}/v1/document/image/${imageId}`;
    const imageResponse = await fetch(imageUrl, { method: "GET" });

    if (!imageResponse.ok) {
      const errorText = await imageResponse.text();
      throw new TRPCError({
        code: "INTERNAL_SERVER_ERROR",
        message: `获取图像失败: ${errorText}`,
      });
    }

    const contentType = imageResponse.headers.get("Content-Type") || "";
    if (!contentType.startsWith("image")) {
      throw new TRPCError({
        code: "INTERNAL_SERVER_ERROR",
        message: "远程服务返回的不是图像",
      });
    }

    const imageBuffer = await imageResponse.buffer();
    const imageBase64 = imageBuffer.toString("base64"); // 转换为 base64 字符串

    return {
      contentType,
      imageBase64,
    };
  });
