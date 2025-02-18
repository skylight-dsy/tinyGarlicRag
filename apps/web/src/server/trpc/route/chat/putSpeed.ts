import { EntityManager } from "@mikro-orm/core";
import { KnowledgeBase } from "src/server/db/entities/knowledgeBase"; // 引入 KnowledgeBase 实体
import { TokenSpeed } from "src/server/db/entities/tokenSpeed";
import { authProcedure } from "src/server/trpc/procedure/base";
import { forkEntityManager } from "src/utils/get-orm";
import { z } from "zod";

export const createTokenSpeedEntry = authProcedure
  .meta({
    openapi: {
      method: "POST",
      path: "/token-speed/create",
      tags: ["token-speed"],
      summary: "添加 TokenSpeed 记录",
    },
  })
  .input(
    z.object({
      knowledgeBaseName: z.string(), // 智能体名称
      conversationCreateTime: z.date().optional(), // 对话创建时间，默认为当前时间
      tokenGenerationSpeed: z.number(), // Token 生成速度
    }),
  )
  .mutation(async ({ input }) => {
    const em: EntityManager = await forkEntityManager();

    // 根据 knowledgeBaseName 查找对应的智能体
    const knowledgeBase = await em.findOne(KnowledgeBase, { name: input.knowledgeBaseName });

    if (!knowledgeBase) {
      throw new Error(`KnowledgeBase with name ${input.knowledgeBaseName} not found`);
    }

    // 创建 TokenSpeed 实例并将数据存储到数据库
    const tokenSpeedEntry = new TokenSpeed({
      knowledgeBaseId: knowledgeBase.id, // 使用查找到的 knowledgeBaseId
      conversationCreateTime: input.conversationCreateTime || new Date(),
      tokenGenerationSpeed: input.tokenGenerationSpeed,
    });

    await em.persistAndFlush(tokenSpeedEntry);

    return {
      status: "success",
      message: "TokenSpeed 记录已添加",
      data: tokenSpeedEntry,
    };
  });
