import { TRPCError } from "@trpc/server";
import fetch from "node-fetch"; // 使用 fetch 发送 HTTP 请求
import { libraryAdminAuthProcedure } from "src/server/trpc/procedure/base";
import { z } from "zod";

// 定义输入模式，包括 doc_ids 和 run 字段
export const ParseDocumentSchema = z.object({
  doc_ids: z.array(z.string().min(1, "文档ID不能为空")).nonempty("必须提供至少一个文档ID"),
  run: z.enum(["0", "1"]).default("1"), // 1表示执行解析
});

// 定义响应模式
export const ParseDocumentResponseSchema = z.object({
  status: z.string(),
  message: z.string(),
  data: z.boolean(),
});

// 定义远程 API 响应类型
interface RemoteParseDocumentResponse {
  data: boolean;
  retcode: number;
  retmsg: string;
}

// 创建解析文件的后端函数
export const parseDocument = libraryAdminAuthProcedure
  .meta({
    openapi: {
      method: "POST",
      path: "/document/parse",
      tags: ["document"],
      summary: "解析指定的文档",
    },
  })
  .input(ParseDocumentSchema)
  .output(ParseDocumentResponseSchema)
  .mutation(async ({ input }) => {
    // 调用远程后端 API 重新解析文档
    const remoteResponse = await fetch(process.env.REMOTE_URL + "/v1/document/run", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        doc_ids: input.doc_ids,
        run: input.run,
      }),
    });

    // 检查远程 API 请求是否成功
    if (!remoteResponse.ok) {
      throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "远程文档解析请求失败" });
    }

    const remoteData = (await remoteResponse.json()) as RemoteParseDocumentResponse;

    // 检查远程响应内容
    if (remoteData.retcode !== 0) {
      throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: `文档解析失败: ${remoteData.retmsg}` });
    }

    return {
      status: "success",
      message: "文档解析成功",
      data: remoteData.data,
    };
  });
