import { TRPCError } from "@trpc/server";
import fetch from "node-fetch";
import { libraryAdminAuthProcedure } from "src/server/trpc/procedure/base";
import { z } from "zod";

// 定义可用的解析器 ID 值
const validParserIds = ["naive", "one", "book", "laws", "paper", "qa",
  "resume", "presentation", "manual","Flow_Chart"] as const;

// 定义输入模式，包括文档 ID、解析器 ID 和可选配置
export const ChangeParserSchema = z.object({
  docId: z.string().min(1, "文档 ID 不能为空"),
  parserId: z.enum(validParserIds), // 使用 enum 限制 parserId 的值
  parserConfig: z
    .object({
      raptor: z.object({ use_raptor: z.boolean() }).optional(),
      chunk_token_num: z.number().optional(),
      delimiter: z.string().optional(),
      layout_recognize: z.boolean().optional(),
    })
    .optional(),
});

// 定义返回数据类型
interface ChangeParserResponse {
  data: boolean; // 表示解析方式更改是否成功
  retcode: number; // 返回码，0 表示成功
  retmsg: string; // 返回消息
}

// 定义响应模式
export const ChangeParserResponseSchema = z.object({
  status: z.string(),
  message: z.string(),
  success: z.boolean(),
});

// 创建更改解析方式的路由
export const changeParserMethod = libraryAdminAuthProcedure
  .meta({
    openapi: {
      method: "POST",
      path: "/document/change_parser",
      tags: ["document"],
      summary: "更改文档解析方式",
    },
  })
  .input(ChangeParserSchema)
  .output(ChangeParserResponseSchema)
  .mutation(async ({ input, ctx: { user } }) => {
    // 验证用户是否存在
    if (!user) {
      throw new TRPCError({ code: "UNAUTHORIZED", message: "用户未登录" });
    }

    // 调用远程后端的 POST 请求，传递文档 ID、解析器 ID 和配置
    const remoteResponse = await fetch(process.env.REMOTE_URL + "/v1/document/change_parser", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        doc_id: input.docId,
        parser_id: input.parserId,
        parser_config: input.parserConfig,
      }),
    });

    // 检查远程请求是否成功
    if (!remoteResponse.ok) {
      const errorText = await remoteResponse.text();
      throw new TRPCError({
        code: "INTERNAL_SERVER_ERROR",
        message: `远程文档解析方式更改失败: ${errorText}`,
      });
    }

    const remoteData = (await remoteResponse.json()) as ChangeParserResponse;

    // 检查返回的数据是否包含成功标识
    if (remoteData.retcode !== 0 || !remoteData.data) {
      throw new TRPCError({
        code: "INTERNAL_SERVER_ERROR",
        message: `更改解析方式失败: ${remoteData.retmsg}`,
      });
    }

    await new Promise((res) => setTimeout(res, 3000));

    // 返回成功响应
    return {
      status: "success",
      message: "文档解析方式更改成功",
      success: true,
    };
  });
