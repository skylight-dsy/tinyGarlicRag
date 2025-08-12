import { EntityManager } from "@mikro-orm/core";
import { TRPCError } from "@trpc/server";
import { KnowledgeBase } from "src/server/db/entities/knowledgeBase";
import { KnowledgeBaseLLM } from "src/server/db/entities/knowledgeBaseLLM";
import { authProcedure } from "src/server/trpc/procedure/base";
import { forkEntityManager } from "src/utils/getOrm";
import { z } from "zod";

export const getParserIdByRemoteId = authProcedure
  .meta({
    openapi: {
      method: "GET",
      path: "/knowledge-base/parser-id",
      tags: ["knowledge-base"],
      summary: "根据知识库 remoteId 返回 parserId",
    },
  })
  .input(z.string()) // remoteId（即 knowledgeBaseId）
  .query(async ({ input }) => {
    const em: EntityManager = await forkEntityManager();

    // 查找对应的 KnowledgeBase
    const knowledgeBase = await em.findOne(KnowledgeBase, { knowledgeBaseId: input });
    if (!knowledgeBase) {
      throw new TRPCError({ code: "NOT_FOUND", message: "知识库不存在" });
    }

    // 查找 KnowledgeBaseLLM
    const kbLlm = await em.findOne(KnowledgeBaseLLM, { knowledgeBase: knowledgeBase.id });
    if (!kbLlm) {
      throw new TRPCError({ code: "NOT_FOUND", message: "知识库的 LLM 配置不存在" });
    }

    // 返回 parserId
    return {
      status: "success",
      parserId: kbLlm.parserId ?? null,
    };
  });
