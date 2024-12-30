import { TRPCError } from "@trpc/server";
import fetch from "node-fetch";
import { authProcedure } from "src/server/trpc/procedure/base";
import { REMOTE_URL } from "src/utils/processEnv";
import { z } from "zod";

// 定义输入模式
export const RemoveChunksSchema = z.object({
  chunkIds: z.array(z.string()).min(1, "至少需要一个 Chunk ID"),
  docId: z.string().min(1, "文档 ID 不能为空"),
});

// 定义返回数据类型
interface RemoveChunksResponse {
  success: boolean; // 表示是否成功
  retcode: number; // 返回码，0 表示成功
  message: string; // 返回消息
}

// 定义响应模式
export const RemoveChunksResponseSchema = z.object({
  status: z.string(),
  message: z.string(),
  success: z.boolean(),
});

// 创建删除 chunks 的路由
export const removeChunksMethod = authProcedure
  .meta({
    openapi: {
      method: "POST",
      path: "/chunk/remove",
      tags: ["chunk"],
      summary: "移除文档的 Chunk",
    },
  })
  .input(RemoveChunksSchema)
  .output(RemoveChunksResponseSchema)
  .mutation(async ({ input, ctx: { user } }) => {
    // 验证用户是否存在
    if (!user) {
      throw new TRPCError({ code: "UNAUTHORIZED", message: "用户未登录" });
    }

    console.log(1111111);
    console.log(JSON.stringify({
      chunk_ids: input.chunkIds,
      doc_id: input.docId,
    }));
    console.log(1111111);

    // 调用远程后端的 POST 请求
    const remoteResponse = await fetch(REMOTE_URL + "/v1/chunk/rm", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        chunk_ids: input.chunkIds,
        doc_id: input.docId,
      }),
    });

    // 检查远程请求是否成功;
    if (!remoteResponse.ok) {
      const errorText = await remoteResponse.text();
      throw new TRPCError({
        code: "INTERNAL_SERVER_ERROR",
        message: `远程移除 Chunk 失败: ${errorText}`,
      });
    }



    const remoteData = (await remoteResponse.json()) as RemoveChunksResponse;

    // 检查返回的数据是否包含成功标识
    if (remoteData.retcode !== 0) {
      throw new TRPCError({
        code: "INTERNAL_SERVER_ERROR",
        message: `移除 Chunk 失败: ${remoteData.message}`,
      });
    }

    // 返回成功响应
    return {
      status: "success",
      message: "Chunk 移除成功",
      success: true,
    };
  });
