import { TRPCError } from "@trpc/server";
import FormData from "form-data";
import fs from "fs";
import fetch from "node-fetch";
import path from "path";
import { authProcedure } from "src/server/trpc/procedure/base";
import { z } from "zod";

// 定义输入模式
export const SubmitAnswerSchema = z.object({
  question: z.string().min(1, "问题不能为空"),
  answer: z.string().min(1, "答案不能为空"),
  kbName: z.string().min(1, "知识库名称不能为空"),
});

// 定义返回数据类型
interface UploadFileResponse {
  data: {
    id: string; // 文件 ID
    location: string; // 文件位置
  };
  retcode: number; // 返回码，0 表示成功
  retmsg: string; // 返回消息
}

// 定义响应模式
export const SubmitAnswerResponseSchema = z.object({
  status: z.string(),
  message: z.string(),
  success: z.boolean(),
});

// 创建提交答案并上传文件的路由
export const submitAnswerMethod = authProcedure
  .meta({
    openapi: {
      method: "POST",
      path: "/answer/submit",
      tags: ["answer"],
      summary: "提交答案并上传到知识库",
    },
  })
  .input(SubmitAnswerSchema)
  .output(SubmitAnswerResponseSchema)
  .mutation(async ({ input, ctx: { user } }) => {
    // 验证用户是否存在
    if (!user) {
      throw new TRPCError({ code: "UNAUTHORIZED", message: "用户未登录" });
    }

    // 将问题和答案生成 .txt 文件
    const answerFileName = `${input.kbName}-${Date.now()}.txt`;
    const answerFilePath = path.join("/tmp", answerFileName);
    const fileContent = `问题: ${input.question}\n\n答案: ${input.answer}`;

    try {
      // 写入文件
      fs.writeFileSync(answerFilePath, fileContent, { encoding: "utf-8" });
    } catch (err) {
      const error = err as Error;
      throw new TRPCError({
        code: "INTERNAL_SERVER_ERROR",
        message: `文件创建失败: ${error.message}`,
      });
    }

    // 读取文件内容并转化为 Buffer
    const fileBuffer = fs.readFileSync(answerFilePath);

    // 创建 FormData 实例
    const formData = new FormData();
    // 将 Buffer 数据添加到 formData 中
    formData.append("file", fileBuffer, answerFileName);
    formData.append("kb_name",input.kbName);

    // 设置上传接口的请求头
    const headers = {
      "Authorization": "Bearer ragflow-BiMzk3N2UyN2VlMjExZWY4MDI5MzQ3Mz",
      ...formData.getHeaders(), // 获取 form-data 库需要的头部
    };

    // 调用远程后端的上传文件接口
    const remoteResponse = await fetch("http://10.129.227.177:7861/v1/api/document/upload", {
      method: "POST",
      headers: headers,
      body: formData,
    });

    const uploadData = (await remoteResponse.json()) as UploadFileResponse;

    // 检查返回的数据
    if (uploadData.retcode !== 0) {

      console.log("-----");
      console.log(uploadData);
      console.log("-----");

      throw new TRPCError({
        code: "INTERNAL_SERVER_ERROR",
        message: `文件上传失败: ${uploadData.retmsg}`,
      });
    }

    // 返回成功响应
    return {
      status: "success",
      message: `答案已成功上传到知识库，文件 ID: ${uploadData.data.id}`,
      success: true,
    };
  });
