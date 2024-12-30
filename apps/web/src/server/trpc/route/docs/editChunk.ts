import { TRPCError } from "@trpc/server";
import fetch from "node-fetch";
import { authProcedure } from "src/server/trpc/procedure/base";
import { REMOTE_URL } from "src/utils/processEnv";
import { z } from "zod";

// 定义输入模式，包括文档 ID 或 Chunk ID、内容和关键词
export const EditChunkSchema = z.object({
  docId: z.string().optional(), // 文档 ID，可选
  chunkId: z.string().min(1, "Chunk ID 不能为空"), // Chunk ID，必需
  contentWithWeight: z.string().min(1, "内容不能为空"), // 更新的内容
  importantKwd: z.array(z.string()).optional(), // 关键词列表，可选
});

// 定义返回数据类型
interface EditChunkResponse {
  data: boolean; // 表示编辑是否成功
  retcode: number; // 返回码，0 表示成功
  retmsg: string; // 返回消息
}

// 定义响应模式
export const EditChunkResponseSchema = z.object({
  status: z.string(),
  message: z.string(),
  success: z.boolean(),
});

// 创建编辑 Chunk 内容的路由
export const editChunkContent = authProcedure
  .meta({
    openapi: {
      method: "POST",
      path: "/chunk/edit_content",
      tags: ["chunk"],
      summary: "编辑 Chunk 内容",
    },
  })
  .input(EditChunkSchema)
  .output(EditChunkResponseSchema)
  .mutation(async ({ input, ctx: { user } }) => {
    // 验证用户是否存在
    if (!user) {
      throw new TRPCError({ code: "UNAUTHORIZED", message: "用户未登录" });
    }

    // 准备请求数据
    const requestData = {
      doc_id: input.docId,
      chunk_id: input.chunkId,
      content_with_weight: input.contentWithWeight,
      important_kwd: input.importantKwd || [],
    };

    // 调用远程后端的 POST 请求
    const remoteResponse = await fetch(REMOTE_URL + "/v1/chunk/set", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(requestData),
    });

    // 检查远程请求是否成功
    if (!remoteResponse.ok) {
      const errorText = await remoteResponse.text();
      throw new TRPCError({
        code: "INTERNAL_SERVER_ERROR",
        message: `远程 Chunk 编辑失败: ${errorText}`,
      });
    }

    const remoteData = (await remoteResponse.json()) as EditChunkResponse;

    // 检查返回的数据是否包含成功标识
    if (remoteData.retcode !== 0 || !remoteData.data) {
      throw new TRPCError({
        code: "INTERNAL_SERVER_ERROR",
        message: `编辑 Chunk 内容失败: ${remoteData.retmsg}`,
      });
    }

    // 返回成功响应
    return {
      status: "success",
      message: "Chunk 内容编辑成功",
      success: true,
    };
  });
