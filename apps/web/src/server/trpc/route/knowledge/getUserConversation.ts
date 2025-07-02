import { EntityManager } from "@mikro-orm/core";
import { UserConversations } from "src/server/db/entities/userConversations";
import { authProcedure } from "src/server/trpc/procedure/base";
import { forkEntityManager } from "src/utils/getOrm";
import { z } from "zod";

// 定义查询参数 Schema
export const GetConversationSchema = z.object({
  conversationId: z.string(), // 需要查询的对话 ID
});

// 定义查询返回 Schema
export const GetConversationResponseSchema = z.object({
  data: z.array(
    z.object({
      id: z.number(),
      question: z.string(),
      answer: z.string(),
      think: z.string().nullable(),
      thinkTime: z.number().nullable(),
      disliked: z.number().nullable(),
      createTime: z.string().nullable(),
      docs: z
        .array(
          z.object({
            content_ltks: z.string().nullable(),
            img_id: z.string().nullable(),
            image_base64: z.string().nullable(), // 返回 Base64 数据
            docName: z.string(),
            kb_name: z.string().nullable(),
            chunk_name: z.string(),
          }),
        )
        .optional(),
      fileNames: z.array(
        z.object({
          fileName: z.string(),
          url: z.string().optional(),
        }),
      ).optional(),

    }),
  ),
});

export const getUserConversation = authProcedure
  .meta({
    openapi: {
      method: "GET",
      path: "/conversations/list",
      tags: ["conversations"],
      summary: "根据 conversationId 获取所有对话记录（按时间顺序）",
    },
  })
  .input(GetConversationSchema)
  .output(GetConversationResponseSchema)
  .query(async ({ input }) => {
    const em: EntityManager = await forkEntityManager();

    const { conversationId } = input;

    // 查询所有相关的对话记录（按时间升序）
    const conversations = await em.find(
      UserConversations,
      { conversationId },
      {
        orderBy: { createTime: "ASC" }, // 按时间升序排序
      },
    );

    // 遍历每个对话记录并处理 docs
    const formattedData = await Promise.all(
      conversations.map(async (conv) => {
        // 处理 docs 数据
        const docsWithBase64 = await Promise.all(
          (conv.docs || []).map(async (doc) => {
            let imageBase64: string | null = null;

            // 如果存在图片 ID，尝试下载并转换为 Base64
            if (doc.img_id) {
              try {
                const imageUrl = `${process.env.REMOTE_URL}/v1/document/image/${doc.img_id}`;
                const imageResponse = await fetch(imageUrl, { method: "GET" });

                if (!imageResponse.ok) {
                  const errorText = await imageResponse.text();
                  throw new Error(`获取图像失败: ${errorText}`);
                }

                const contentType = imageResponse.headers.get("Content-Type") || "";
                if (!contentType.startsWith("image")) {
                  throw new Error("远程服务返回的不是图像");
                }

                const imageBuffer = await imageResponse.arrayBuffer();
                imageBase64 = Buffer.from(imageBuffer).toString("base64");
              } catch (error) {
                console.error(`无法获取图像 img_id=${doc.img_id}:`, error);
              }
            }

            // 返回处理后的文档数据
            return {
              ...doc,
              image_base64: imageBase64, // 添加 Base64 数据
              kb_name: doc.kb_name ?? "", // Ensure kb_name is null if undefined
            };
          }),
        );

        // 返回格式化的对话记录
        return {
          id: conv.id,
          question: conv.question,
          answer: conv.answer,
          think: conv.think ?? null,
          thinkTime: conv.thinkTime ?? null,
          disliked: conv.disliked ?? null,
          createTime: conv.createTime ? conv.createTime.toISOString() : null,
          docs: docsWithBase64, // 返回处理过的 docs 数据
          fileNames: Array.isArray(conv.fileNames)
            ? conv.fileNames.map((f) => typeof f === "string" ? { fileName: f } : f)
            : [],
        };
      }),
    );

    return { data: formattedData };
  });
