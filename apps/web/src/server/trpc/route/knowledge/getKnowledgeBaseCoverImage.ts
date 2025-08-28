import { EntityManager } from "@mikro-orm/core";
import { KnowledgeBase } from "src/server/db/entities/knowledgeBase";
import { libraryAdminAuthProcedure } from "src/server/trpc/procedure/base";
import { forkEntityManager } from "src/utils/getOrm";
import { z } from "zod";

export const getKnowledgeBaseCoverImage = libraryAdminAuthProcedure
  .meta({
    openapi: {
      method: "GET",
      path: "/knowledge-base/cover-image",
      tags: ["knowledge-base"],
      summary: "获取知识库封面图片",
    },
  })
  .input(z.object({ id: z.number() }))
  .query(async ({ input }) => {
    const em: EntityManager = await forkEntityManager();
    const kb = await em.findOne(KnowledgeBase, { id: input.id });
    return {
      coverImage: kb?.coverImage || null,
    };
  });
