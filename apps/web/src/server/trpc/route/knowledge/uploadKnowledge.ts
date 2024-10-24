import { EntityManager } from "@mikro-orm/core";
import { TRPCError } from "@trpc/server";
import { KnowledgeBase } from "src/server/db/entities/knowledgeBase"; // 引入知识库实体
import { authProcedure } from "src/server/trpc/procedure/base";
import { forkEntityManager } from "src/utils/get-orm";
import { z } from "zod";

// 定义输入模式
export const UploadKnowledgeBaseSchema = z.object({
  name: z.string(), // 知识库名称
  description: z.string().optional(), // 知识库描述（可选）
  coverImage: z.string().optional(), // 知识库封面图片（可选）
});

// 定义响应模式
export const UploadKnowledgeBaseResponseSchema = z.object({
  status: z.string(),
  message: z.string(),
  knowledgeBaseId: z.number(), // 返回新知识库的ID
});

// 使用 authProcedure 创建路由
export const uploadKnowledgeBase = authProcedure
  .meta({
    openapi: {
      method: "POST",
      path: "/knowledge-bases/upload",
      tags: ["knowledge-bases"],
      summary: "上传知识库",
    },
  })
  .input(UploadKnowledgeBaseSchema)
  .output(UploadKnowledgeBaseResponseSchema)
  .mutation(async ({ input, ctx: { user } }) => {
    const em: EntityManager = await forkEntityManager();

    // 验证用户是否存在
    if (!user?.id) {
      throw new TRPCError({ code: "UNAUTHORIZED", message: "用户未登录" });
    }

    // 创建 KnowledgeBase 实例
    const newKnowledgeBase = new KnowledgeBase({
      name: input.name,
      description: input.description,
      coverImage: input.coverImage,
      userId: user.id, // 关联当前用户
    });

    // 将知识库保存到数据库
    await em.persistAndFlush(newKnowledgeBase);

    return {
      status: "success",
      message: "知识库已成功上传",
      knowledgeBaseId: newKnowledgeBase.id, // 返回新知识库的ID
    };
  });
