import { EntityManager } from "@mikro-orm/core";
import { ConversationList } from "src/server/db/entities/conversationList";
import { KnowledgeBase, PublishStatus } from "src/server/db/entities/knowledgeBase";
import { KnowledgeBaseLLM } from "src/server/db/entities/knowledgeBaseLLM";
import { KnowledgeBaseUserRelation } from "src/server/db/entities/knowledgeBaseUserRelation";
import { User } from "src/server/db/entities/user";
import { UserFavoriteKnowledgeBase } from "src/server/db/entities/userFavoriteKnowledgeBase";
import { authProcedure } from "src/server/trpc/procedure/base";
import { overlayForEndUser } from "src/server/utils/overlayPublishedSnapshot";
import { forkEntityManager } from "src/utils/getOrm";
import { z } from "zod";

// 递归生成部门全路径
function getDepartmentFullPath(dept?: any): string {
  if (!dept) return "";
  const names: string[] = [];
  let current = dept;
  while (current) {
    names.unshift(current.name);
    current = current.parent;
  }
  return names.join("/");
}

export const KnowledgeBaseDataSchema = z.object({
  id: z.number(),
  name: z.string(),
  description: z.string(),
  isPublished: z.boolean(),
  createTime: z.date(),
  coverImage: z.string().nullable(),
  knowledgeBaseId: z.string().optional(),
  creator: z.object({
    name: z.string(),
    department: z.string(),
  }),
  isFavorite: z.boolean().optional(),
  conversationCount: z.number().optional(),
  llmId: z.string(),
});

export const GetUserAccessibleKnowledgeBasesResponseSchema = z.object({
  status: z.string(),
  data: z.array(KnowledgeBaseDataSchema),
});

export type KnowledgeBaseData = z.infer<typeof KnowledgeBaseDataSchema>;

export const getUserAccessibleKnowledgeBases = authProcedure
  .meta({
    openapi: {
      method: "GET",
      path: "/knowledge-base/accessible",
      tags: ["knowledge-base"],
      summary: "获取用户可访问的智能体列表",
    },
  })
  // 没有输入参数，所以不用 .input()
  .output(GetUserAccessibleKnowledgeBasesResponseSchema)
  .query(async ({ ctx: { user } }) => {
    const em: EntityManager = await forkEntityManager();

    // 端用户可见性：publishStatus === PUBLISHED
    const isPublishedForEnd = (kb: KnowledgeBase) =>
      kb.publishStatus === PublishStatus.PUBLISHED;

    // 1. 获取与当前用户相关的所有 KnowledgeBaseUserRelation 实体
    const userRelations = await em.find(
      KnowledgeBaseUserRelation,
      { user: user.id },
      { populate: ["knowledgeBase"]},
    );

    // 2. 使用 Map 去重
    const knowledgeBaseMap = new Map<number, KnowledgeBase>();
    userRelations.forEach((relation) => {
      const kb = relation.knowledgeBase;
      if (isPublishedForEnd(kb) && !knowledgeBaseMap.has(kb.id)) {
        knowledgeBaseMap.set(kb.id, kb);
      }
    });

    // 3. 获取所有公开知识库
    const publicKnowledgeBases = await em.find(
      KnowledgeBase,
      { publishStatus: PublishStatus.PUBLISHED, permission: "public" },
    );
    publicKnowledgeBases.forEach((kb) => {
      if (!knowledgeBaseMap.has(kb.id)) {
        knowledgeBaseMap.set(kb.id, kb);
      }
    });

    // 4. 收集所有创建者 userId
    const creatorUserIds = Array.from(knowledgeBaseMap.values())
      .map((kb) => kb.userId)
      .filter(Boolean);

    // 5. 批量查找 User 信息（递归 populate 部门父级）
    const users = await em.find(
      User,
      { id: { $in: creatorUserIds } },
      { populate: ["department.parent.parent.parent"]},
    );
    const userMap = new Map<number, User>();
    users.forEach((u) => userMap.set(u.id, u));

    // 6. 查找用户已收藏的知识库id
    const favorites = await em.find(UserFavoriteKnowledgeBase, {
      user: user.id,
    }, { populate: ["knowledgeBase"]});
    const favoriteKbIds = new Set(favorites.map((f) => f.knowledgeBase.id));

    // 7. 统计每个知识库的会话数量
    const kbIds = Array.from(knowledgeBaseMap.values()).map((kb) => kb.id);
    const conversations = await em.find(ConversationList, {
      knowledgeBaseId: { $in: kbIds },
    });
    const kbIdToConversationCount = new Map<number, number>();
    conversations.forEach((conv) => {
      if (conv.knowledgeBaseId) {
        kbIdToConversationCount.set(
          conv.knowledgeBaseId,
          (kbIdToConversationCount.get(conv.knowledgeBaseId) || 0) + 1,
        );
      }
    });

    // 7.1 查找所有相关 KnowledgeBaseLLM
    const kbLLMs = await em.find(KnowledgeBaseLLM, {
      knowledgeBase: { $in: kbIds },
    });

    // 7.2 建立 kbId -> KnowledgeBaseLLM 的映射
    const kbIdToLLM = new Map<number, KnowledgeBaseLLM>();
    kbLLMs.forEach((llm) => {
      kbIdToLLM.set(llm.knowledgeBase.id, llm);
    });

    // 8. 组装返回数据（端用户视角先 overlay publishedSnapshot）
    const data = Array.from(knowledgeBaseMap.values()).map((kbRaw) => {
      const kb = overlayForEndUser(kbRaw, { id: user.id, role: user.role });
      const creator = userMap.get(kb.userId);
      const llm = kbIdToLLM.get(kb.id);
      return {
        id: kb.id,
        name: kb.name,
        description: kb.description,
        isPublished: kb.isPublished,
        createTime: kb.createTime,
        coverImage: kb.coverImage ?? null,
        knowledgeBaseId: kb.knowledgeBaseId ?? undefined,
        creator: {
          name: creator?.name ?? "",
          department: creator?.department
            ? getDepartmentFullPath(creator.department)
            : "",
        },
        isFavorite: favoriteKbIds.has(kb.id),
        conversationCount: kbIdToConversationCount.get(kb.id) || 0,
        llmId: llm?.llmId || process.env.NEXT_PUBLIC_LLM_V3,
      } as KnowledgeBaseData;
    });
    return {
      status: "success",
      data,
    };
  });
