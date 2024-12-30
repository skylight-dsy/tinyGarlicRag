import { EntityManager } from "@mikro-orm/core";
import { TRPCError } from "@trpc/server";
import fetch from "node-fetch"; // 使用 fetch 发送 HTTP 请求
import { Role, User } from "src/server/db/entities/user";
import { authProcedure } from "src/server/trpc/procedure/base";
import { forkEntityManager } from "src/utils/get-orm";
import { REMOTE_URL } from "src/utils/processEnv";
import { z } from "zod";

// 定义输入模式，包括 doc_id 和 status 字段
export const ChangeDocumentStatusSchema = z.object({
  doc_id: z.string().min(1, "文档ID不能为空"),
  status: z.enum(["0", "1"]), // 0表示不启用，1表示启用
});

// 定义响应模式
export const ChangeDocumentStatusResponseSchema = z.object({
  status: z.string(),
  message: z.string(),
  data: z.boolean(),
});

// 定义远程 API 响应类型
interface RemoteDocumentStatusResponse {
  data: boolean;
  retcode: number;
  retmsg: string;
}

// 创建更改文件状态的后端函数
export const changeDocumentStatus = authProcedure
  .meta({
    openapi: {
      method: "POST",
      path: "/document/change-status",
      tags: ["document"],
      summary: "更改文档启用状态",
    },
  })
  .input(ChangeDocumentStatusSchema)
  .output(ChangeDocumentStatusResponseSchema)
  .mutation(async ({ input, ctx: { user } }) => {
    const em: EntityManager = await forkEntityManager();

    // 验证用户是否存在
    const foundUser = await em.findOne(User, { id: user?.id });
    if (!foundUser) {
      throw new TRPCError({ code: "NOT_FOUND", message: "用户未找到" });
    }

    // 检查用户是否有管理员权限
    if (foundUser.role !== Role.ADMIN && foundUser.role !== Role.LIBRARY_ADMIN) {
      throw new TRPCError({ code: "FORBIDDEN", message: "权限不足，无法更改文档状态" });
    }

    // 调用远程后端 API 更改文档状态
    const remoteResponse = await fetch(REMOTE_URL + "/v1/document/change_status", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        doc_id: input.doc_id,
        status: input.status,
      }),
    });

    // 检查远程 API 请求是否成功
    if (!remoteResponse.ok) {
      throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "远程文档状态更改请求失败" });
    }

    const remoteData = (await remoteResponse.json()) as RemoteDocumentStatusResponse;

    // 检查远程响应内容
    if (remoteData.retcode !== 0) {
      throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: `文档状态更改失败: ${remoteData.retmsg}` });
    }

    return {
      status: "success",
      message: "文档状态更改成功",
      data: remoteData.data,
    };
  });
