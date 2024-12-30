import { TRPCError } from "@trpc/server";
import fetch from "node-fetch";
import { authProcedure } from "src/server/trpc/procedure/base";
import { REMOTE_URL } from "src/utils/processEnv";
import { z } from "zod";

// 定义输入模式
export const RenameDocumentSchema = z.object({
  docId: z.string().min(1, "文档 ID 不能为空"),
  newName: z.string().min(1, "新文件名不能为空"),
});

interface RenameDocumentResponse {
  data: boolean; // 表示重命名操作是否成功
  retcode: number; // 返回码，0 表示成功
  retmsg: string; // 返回消息，通常是 "success"
}

// 定义响应模式
export const RenameDocumentResponseSchema = z.object({
  status: z.string(),
  message: z.string(),
  success: z.boolean(),
});

// 使用 authProcedure 创建重命名文件的路由
export const renameDocument = authProcedure
  .meta({
    openapi: {
      method: "POST",
      path: "/document/rename",
      tags: ["document"],
      summary: "重命名文档",
    },
  })
  .input(RenameDocumentSchema)
  .output(RenameDocumentResponseSchema)
  .mutation(async ({ input, ctx: { user } }) => {
    // 验证用户是否存在
    if (!user) {
      throw new TRPCError({ code: "UNAUTHORIZED", message: "用户未登录" });
    }

    // 调用远程后端的 POST 请求，传递 doc_id 和新名称
    const remoteResponse = await fetch(REMOTE_URL + "/v1/document/rename", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        doc_id: input.docId,
        name: input.newName,
      }),
    });

    // 检查远程请求是否成功
    if (!remoteResponse.ok) {
      const errorText = await remoteResponse.text();
      throw new TRPCError({
        code: "INTERNAL_SERVER_ERROR",
        message: `远程文档重命名失败: ${errorText}`,
      });
    }

    const remoteData = (await remoteResponse.json()) as RenameDocumentResponse;

    // 检查返回的数据是否包含成功标识
    if (remoteData.retcode !== 0 || !remoteData.data) {
      throw new TRPCError({
        code: "INTERNAL_SERVER_ERROR",
        message: `重命名失败: ${remoteData.retmsg}`,
      });
    }

    // 返回成功响应
    return {
      status: "success",
      message: "文档重命名成功",
      success: true,
    };
  });
