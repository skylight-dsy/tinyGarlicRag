import { EntityManager } from "@mikro-orm/core";
import { TRPCError } from "@trpc/server";
import axios from "axios";
import { KnowledgeBase } from "src/server/db/entities/knowledgeBase";
import { User } from "src/server/db/entities/user";
import { UserFavoriteKnowledgeBase } from "src/server/db/entities/userFavoriteKnowledgeBase";
import { authProcedure } from "src/server/trpc/procedure/base";
import { forkEntityManager } from "src/utils/getOrm";
import { z } from "zod";

// 定义返回数据的类型
export interface SanitizedKnowledgeBase {
  id: number;
  name: string;
  description?: string;
  userId: number;
  username?: string;
  createTime?: Date;
  updateTime?: Date;
  knowledgeBaseId?: string;
  coverImage?: string;
  isFavorite: boolean;
}

// 远程接口返回数据类型
interface RemoteScheduleResponse {
  data: {
    Best_answer: string;
    dialog_id: string;
    most_relevant_kb: string;
    most_relevant_name: string;
    related_kbs: string[];
    search_method: string;
  };
  retcode: number;
  retmsg: string;
}

// 知识库调度功能
export const scheduleKnowledge = authProcedure
  .meta({
    openapi: {
      method: "POST",
      path: "/knowledge-base/schedule",
      tags: ["knowledge-base"],
      summary: "智能体知识库调度功能",
    },
  })
  .input(
    z.object({
      query: z.string(),
      knowledgeIds: z.array(z.string()),
    }),
  )
  .mutation<{
  mostRelevantKb: SanitizedKnowledgeBase | undefined;
  relatedKbs: SanitizedKnowledgeBase[];
}>(async ({ input, ctx: { user } }) => {
    const { query, knowledgeIds } = input;

    const em: EntityManager = await forkEntityManager();

    const knowledgeBases = (await em.find(KnowledgeBase, {
      id: { $in: knowledgeIds.map((id) => parseInt(id, 10)) },
    })).filter((kb) => kb.name !== "智慧报告");

    if (!knowledgeBases || knowledgeBases.length === 0) {
      throw new TRPCError({ code: "NOT_FOUND", message: "未找到对应的知识库" });
    }

    const favoriteRecords = await em.find(UserFavoriteKnowledgeBase, {
      user: { id: user.id },
      knowledgeBase: { id: { $in: knowledgeBases.map((kb) => kb.id) } },
    });

    const favoriteKnowledgeBaseIds = new Set(favoriteRecords.map((record) => record.knowledgeBase.id));

    const remoteKnowledgeBaseIds = knowledgeBases
      .map((kb) => kb.knowledgeBaseId)
      .filter((id) => id !== undefined && id !== null);

    const remoteKnowledgeBaseId = knowledgeBases[0].knowledgeBaseId;

    if (!remoteKnowledgeBaseId) {
      throw new TRPCError({ code: "BAD_REQUEST", message: "知识库中没有有效的远程 ID" });
    }

    const dialogUrl = process.env.REMOTE_URL + "/v1/dialog/set";
    const dialogPayload = {
      name: "Default Conversation",
      kb_ids: [remoteKnowledgeBaseId],
      llm_id: process.env.NEXT_PUBLIC_DEEPSEEKV3 || "gpt-4o",
    };

    const dialogResponse = await fetch(dialogUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(dialogPayload),
    });

    if (!dialogResponse.ok) {
      throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "获取或更新 Dialog 设置失败" });
    }

    const dialogData = await dialogResponse.json();
    const dialogId = dialogData.data?.id;

    if (!dialogId) {
      throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "远程服务返回的 Dialog ID 异常" });
    }

    const remoteApiUrl = process.env.REMOTE_URL + "/v1/dialog/schedule_knowledge";
    try {
      const response = await axios.post<RemoteScheduleResponse>(remoteApiUrl, {
        query,
        dialog_id: dialogId,
        knowledge_ids: remoteKnowledgeBaseIds,
      });


      // ✅ 关键修改：正确解析嵌套的 data 对象
      const remoteData = response.data.data;
      const { most_relevant_kb, related_kbs } = remoteData;

      // ✅ 过滤掉 "无相关知识库" 这样的无效值
      const validRelatedKbs = related_kbs.filter(
        (kb) => kb && kb !== "无相关知识库" && kb.trim() !== "",
      );

      console.log("最相关知识库ID:", most_relevant_kb);
      console.log("相关知识库IDs:", validRelatedKbs);

      // 根据 most_relevant_kb 和 related_kbs 查找对应的知识库对象
      const mostRelevantKnowledgeBase = knowledgeBases.find(
        (kb) => kb.knowledgeBaseId === most_relevant_kb,
      );

      const relatedKnowledgeBases = knowledgeBases.filter((kb) =>
        validRelatedKbs.includes(kb.knowledgeBaseId || ""),
      );

      const relatedUserIds = relatedKnowledgeBases.map((kb) => kb.userId);
      const users = await em.find(User, { id: { $in: relatedUserIds } });
      const userMap = new Map(users.map((user) => [user.id, user.name]));

      const sanitizeKnowledgeBase = (kb: KnowledgeBase): SanitizedKnowledgeBase => {
        const { permission, isPublished, ...rest } = kb;
        return {
          ...rest,
          username: userMap.get(kb.userId),
          isFavorite: favoriteKnowledgeBaseIds.has(kb.id),
        };
      };

      return {
        mostRelevantKb: mostRelevantKnowledgeBase
          ? sanitizeKnowledgeBase(mostRelevantKnowledgeBase)
          : undefined,
        relatedKbs: relatedKnowledgeBases.map(sanitizeKnowledgeBase),
      };
    } catch (error) {
      console.error("调度知识库出错:", error);
      // 返回空结果而不是抛出错误
      return {
        mostRelevantKb: undefined,
        relatedKbs: [],
      };
    }
  });
