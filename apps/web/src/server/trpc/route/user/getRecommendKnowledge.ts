import { EntityManager } from "@mikro-orm/core";
import { TRPCError } from "@trpc/server";
import axios from "axios";
import { KnowledgeBase } from "src/server/db/entities/knowledgeBase";
import { KnowledgeBaseLLM } from "src/server/db/entities/knowledgeBaseLLM";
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
  username?: string; // 新增字段：用户名
  createTime?: Date;
  updateTime?: Date;
  knowledgeBaseId?: string;
  coverImage?: string;
  isFavorite: boolean; // 新增字段：是否被用户收藏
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
      query: z.string(), // 用户问题
      knowledgeIds: z.array(z.string()), // 知识库ID列表
    }),
  )
  .mutation<{
  mostRelevantKb: SanitizedKnowledgeBase | undefined;
  relatedKbs: SanitizedKnowledgeBase[];
}>(async ({ input, ctx: { user } }) => {
    const { query, knowledgeIds } = input;

    // 初始化 EntityManager
    const em: EntityManager = await forkEntityManager();

    // 根据传入的 knowledgeIds 查询对应的 KnowledgeBase 实体
    const knowledgeBases = await em.find(KnowledgeBase, {
      id: { $in: knowledgeIds.map((id) => parseInt(id, 10)) },
    });

    // 如果找不到任何知识库，抛出错误
    if (!knowledgeBases || knowledgeBases.length === 0) {
      throw new TRPCError({ code: "NOT_FOUND", message: "未找到对应的知识库" });
    }

    // 获取当前用户的收藏记录
    const favoriteRecords = await em.find(UserFavoriteKnowledgeBase, {
      user: { id: user!.id },
      knowledgeBase: { id: { $in: knowledgeBases.map((kb) => kb.id) } },
    });

    // 创建一个 Map，用于快速判断知识库是否被用户收藏
    const favoriteKnowledgeBaseIds = new Set(favoriteRecords.map((record) => record.knowledgeBase.id));

    // 获取第一个知识库的 userId
    const userId = knowledgeBases[0].userId;

    // 查询用户信息
    const userEntity = await em.findOne(User, { id: userId });
    if (!userEntity) {
      throw new TRPCError({ code: "NOT_FOUND", message: "未找到知识库关联的用户" });
    }

    // 返回不为undefined的知识库的 knowledgeBaseId
    const remoteKnowledgeBaseIds = knowledgeBases
      .map((kb) => kb.knowledgeBaseId)
      .filter((id) => id !== undefined && id !== null);

    // 提取所有知识库的 knowledgeBaseId
    const remoteKnowledgeBaseId = knowledgeBases[0].knowledgeBaseId;

    // 如果没有有效的 knowledgeBaseId，抛出错误
    if (!remoteKnowledgeBaseId) {
      throw new TRPCError({ code: "BAD_REQUEST", message: "知识库中没有有效的远程 ID" });
    }

    // 调用远程服务获取 dialog_id
    const dialogUrl = process.env.REMOTE_URL + "/v1/dialog/set";
    const dialogPayload = {
      name: "Default Conversation", // 默认会话名称
      kb_ids: [remoteKnowledgeBaseId], // 使用智能体 ID
      llm_id: process.env.NEXT_PUBLIC_DEEPSEEKV3 || "gpt-4o", // 默认 LLM 模型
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
    console.log(remoteKnowledgeBaseIds);
    // 调用远程后端接口的 URL
    const remoteApiUrl = process.env.REMOTE_URL + "/v1/dialog/schedule_knowledge";
    try {
      // 调用远程后端接口
      const response = await axios.post(remoteApiUrl, {
        query,
        dialog_id: dialogId, // 使用获取的 dialogId
        knowledge_ids: remoteKnowledgeBaseIds,
      });

      // 解析远程接口返回数据
      const { most_relevant_kb, related_kbs } = response.data;

      // 根据 most_relevant_kb 和 related_kbs 查找对应的知识库对象
      const mostRelevantKnowledgeBase = knowledgeBases.find(
        (kb) => kb.knowledgeBaseId === most_relevant_kb,
      );

      const relatedKnowledgeBases = knowledgeBases.filter((kb) =>
        related_kbs.includes(kb.knowledgeBaseId),
      );

      // 获取 relatedKnowledgeBases 中所有的 userId
      const relatedUserIds = relatedKnowledgeBases.map((kb) => kb.userId);

      // 查询用户信息
      const users = await em.find(User, { id: { $in: relatedUserIds } });
      const userMap = new Map(users.map((user) => [user.id, user.name])); // 创建用户 ID 和用户名的映射

      // 去掉 `permission` 和 `isPublished` 属性，并根据 userId 查找用户名
      const sanitizeKnowledgeBase = (kb: KnowledgeBase): SanitizedKnowledgeBase => {
        const { permission, isPublished, ...rest } = kb;
        return {
          ...rest,
          username: userMap.get(kb.userId), // 根据 userId 获取用户名
          isFavorite: favoriteKnowledgeBaseIds.has(kb.id), // 判断是否被用户收藏
        };
      };

      return {
        mostRelevantKb: mostRelevantKnowledgeBase
          ? sanitizeKnowledgeBase(mostRelevantKnowledgeBase)
          : undefined,
        relatedKbs: relatedKnowledgeBases.map(sanitizeKnowledgeBase),
      };
    } catch (error) {
      // ===== 这里改为直接返回空结果 =====
      return {
        mostRelevantKb: undefined,
        relatedKbs: [],
      };
      throw new Error("调用知识库调度服务失败，请稍后重试");
    }
  });
