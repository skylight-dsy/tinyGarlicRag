import { EntityManager } from "@mikro-orm/core";
import { TRPCError } from "@trpc/server";
import FormData from "form-data";
import { User } from "src/server/db/entities/user";
import { authProcedure } from "src/server/trpc/procedure/base";
import { forkEntityManager } from "src/utils/get-orm";
import { REMOTE_URL } from "src/utils/processEnv";
import { z } from "zod";

// 定义输入模式，允许 fileContent 是任意的 Blob 或 Buffer
export const UploadFileToKnowledgeBaseSchema = z.object({
  knowledgeBaseName: z.string(),
  fileContent: z.instanceof(Buffer), // 确保接收的是 Buffer 数据
});

// 定义响应模式
export const UploadFileToKnowledgeBaseResponseSchema = z.object({
  status: z.string(),
  message: z.string(),
});

export const uploadFileToKnowledgeBase = authProcedure
  .meta({
    openapi: {
      method: "POST",
      path: "/knowledge-base/upload-file",
      tags: ["knowledge-base"],
      summary: "上传文件到知识库",
    },
  })
  .input(UploadFileToKnowledgeBaseSchema)
  .output(UploadFileToKnowledgeBaseResponseSchema)
  .mutation(async ({ input, ctx: { user } }) => {
    const em: EntityManager = await forkEntityManager();

    // 验证用户是否存在
    const foundUser = await em.findOne(User, { id: user?.id });
    if (!foundUser) {
      throw new TRPCError({ code: "NOT_FOUND", message: "用户未找到" });
    }

    // 构建 FormData 对象
    const formData = new FormData();
    formData.append("kb_name", input.knowledgeBaseName);
    formData.append("file", input.fileContent); // 添加文件名参数
    formData.append("api_key", "ragflow-NlYWJiYzk2YzY4NDExZWY4NjNhMDA1MD");

    // 调用远程后端接口上传文件
    const remoteResponse = await fetch(REMOTE_URL + "/v1/kb/upload_file", {
      method: "POST",
      body: formData as any,
      headers: formData.getHeaders(),
    });

    // 检查远程请求是否成功
    if (!remoteResponse.ok) {
      const errorText = await remoteResponse.text();
      throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: `文件上传到远程知识库失败: ${errorText}` });
    }

    return {
      status: "success",
      message: "文件已成功上传到知识库",
    };
  });
