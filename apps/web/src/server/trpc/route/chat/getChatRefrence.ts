import { TRPCError } from "@trpc/server";
import { authProcedure } from "src/server/trpc/procedure/base";
import { REMOTE_URL } from "src/utils/processEnv";
import { z } from "zod";

// 定义输入模式
export const GetLastReferenceSchema = z.object({
  conversationId: z.string().min(1, "对话ID不能为空"),
});

// 定义响应模式
export const GetLastReferenceResponseSchema = z.array(
  z.object({
    content_ltks: z.string().nullable(),
    img_id: z.string().nullable(),
    image_base64: z.string().nullable(), // 新增字段
  }),
);

// 创建获取对话引用来源的后端函数
export const getLastReference = authProcedure
  .meta({
    openapi: {
      method: "GET",
      path: "/conversation/getLastReference",
      tags: ["conversation"],
      summary: "获取对话引用来源最后一个reference的所有chunks指定属性",
    },
  })
  .input(GetLastReferenceSchema)
  .output(GetLastReferenceResponseSchema)
  .query(async ({ input, ctx: { user } }) => {
    if (!user) {
      throw new TRPCError({ code: "UNAUTHORIZED", message: "用户未认证" });
    }

    try {
      const response = await fetch(
        `${REMOTE_URL}/conversation/get?conversation_id=${encodeURIComponent(input.conversationId)}`,
        {
          method: "GET",
        },
      );

      if (!response.ok) {
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: `远程服务错误: ${response.status} ${response.statusText}`,
        });
      }

      const data = await response.json();

      // 检查返回数据格式
      const references = data?.data?.reference;

      if (!Array.isArray(references) || references.length === 0) {
        throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "远程数据格式不正确或没有引用数据" });
      }

      // 获取 reference 的最后一个元素
      const lastReference = references[references.length - 1];

      // 从最后一个 reference 的 chunks 提取所需字段
      const chunks = lastReference?.chunks;
      if (!Array.isArray(chunks) || chunks.length === 0) {
        throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "引用中没有chunks数据" });
      }

      // 提取每个 chunk 的 content_ltks 和 img_id 属性，并处理 img_id 转 Base64
      const result = await Promise.all(
        chunks.map(async (chunk: any) => {
          const contentLtks = chunk?.content_ltks || null;
          const imgId = chunk?.img_id || null;

          let imageBase64: string | null = null;
          if (imgId) {
            const imageUrl = `${REMOTE_URL}/v1/document/image/${imgId}`;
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

            const imageBuffer = await imageResponse.arrayBuffer();
            imageBase64 = Buffer.from(imageBuffer).toString("base64");
          }

          return { content_ltks: contentLtks, img_id: imgId, image_base64: imageBase64 };
        }),
      );

      return result;
    } catch (error: any) {
      throw new TRPCError({
        code: "INTERNAL_SERVER_ERROR",
        message: `获取引用来源失败: ${error.message}`,
      });
    }
  });
