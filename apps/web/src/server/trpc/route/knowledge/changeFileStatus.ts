import { EntityManager } from "@mikro-orm/core";
import { TRPCError } from "@trpc/server";
import fetch from "node-fetch"; // 使用 fetch 发送 HTTP 请求
import { KnowledgeBase, PublishStatus } from "src/server/db/entities/knowledgeBase";
import { libraryAdminAuthProcedure } from "src/server/trpc/procedure/base";
import { getPendingAuditAddedDocIds } from "src/server/utils/pendingDocumentAudit";
import { forkEntityManager } from "src/utils/getOrm";
import { z } from "zod";

// 定义输入模式，包括 doc_id 和 status 字段
export const ChangeDocumentStatusSchema = z.object({
  doc_id: z.string().min(1, "文档ID不能为空"),
  status: z.enum(["0", "1"]), // 0表示不启用，1表示启用
  kbLocalId: z.number().optional(),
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
export const changeDocumentStatus = libraryAdminAuthProcedure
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
  .mutation(async ({ input }) => {
    const em: EntityManager = await forkEntityManager();

    if (input.status === "1" && input.kbLocalId !== undefined) {
      const knowledgeBase = await em.findOne(KnowledgeBase, { id: input.kbLocalId });

      if (knowledgeBase?.publishStatus === PublishStatus.PUBLISHED) {
        const pendingAuditDocIds = await getPendingAuditAddedDocIds(em, knowledgeBase.id);

        if (pendingAuditDocIds.has(input.doc_id)) {
          throw new TRPCError({
            code: "BAD_REQUEST",
            message: "该文件正在审核中，审核通过后将自动启用",
          });
        }
      }
    }

    // 调用远程后端 API 更改文档状态
    const remoteResponse = await fetch(process.env.REMOTE_URL + "/v1/document/change_status", {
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
