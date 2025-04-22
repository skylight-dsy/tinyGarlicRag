import { EntityManager } from "@mikro-orm/core";
import { TRPCError } from "@trpc/server";
import axios from "axios";
import { ConversationList } from "src/server/db/entities/conversationList";
import { KnowledgeBase } from "src/server/db/entities/knowledgeBase";
import { authProcedure } from "src/server/trpc/procedure/base";
import { forkEntityManager } from "src/utils/getOrm";
import { z } from "zod";

// 定义返回数据的类型
export interface SanitizedKnowledgeBase {
  id: number;
  name: string;
  description?: string;
  userId: number;
  createTime?: Date;
  updateTime?: Date;
  knowledgeBaseId?: string;
  coverImage?: string;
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
      remoteConversationId: z.string(), // 前端传来的远程对话ID
      knowledgeIds: z.array(z.string()), // 知识库ID列表
    }),
  )
  .mutation<{
  mostRelevantKb: SanitizedKnowledgeBase | null;
  relatedKbs: SanitizedKnowledgeBase[];
}>(async ({ input }) => {
    const { query, remoteConversationId, knowledgeIds } = input;

    // 初始化 EntityManager
    const em: EntityManager = await forkEntityManager();

    // 根据 remoteConversationId 查询对应的 dialogId
    const conversation = await em.findOne(ConversationList, {
      remoteConversationId,
    });

    // 如果未找到对应的对话记录，抛出错误
    if (!conversation || !conversation.dialogID) {
      throw new TRPCError({ code: "NOT_FOUND", message: "未找到对应的对话记录" });
    }

    const dialogId = conversation.dialogID; // 获取对应的 dialogId

    // 根据传入的 knowledgeIds 查询对应的 KnowledgeBase 实体
    const knowledgeBases = await em.find(KnowledgeBase, {
      id: { $in: knowledgeIds.map((id) => parseInt(id, 10)) }, // 将字符串 ID 转为数字
    });

    // 如果找不到任何知识库，抛出错误
    if (!knowledgeBases || knowledgeBases.length === 0) {
      throw new TRPCError({ code: "NOT_FOUND", message: "未找到对应的知识库" });
    }

    // 提取所有知识库的 knowledgeBaseId
    const remoteKnowledgeBaseIds = knowledgeBases
      .map((kb) => kb.knowledgeBaseId)
      .filter((id): id is string => !!id); // 过滤掉 null 或 undefined 的值

    // 如果没有有效的 knowledgeBaseId，抛出错误
    if (remoteKnowledgeBaseIds.length === 0) {
      throw new TRPCError({ code: "BAD_REQUEST", message: "知识库中没有有效的远程 ID" });
    }

    // 调用远程后端接口的 URL
    const remoteApiUrl = process.env.REMOTE_URL + "/v1/dialog/schedule_knowledge";
    try {
      // 调用远程后端接口
      const response = await axios.post(remoteApiUrl, {
        query,
        dialog_id: dialogId, // 使用转换后的 dialogId
        knowledge_ids: remoteKnowledgeBaseIds, // 使用远程 ID 列表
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

      // 去掉 `permission` 和 `isPublished` 属性
      const sanitizeKnowledgeBase = (kb: KnowledgeBase): SanitizedKnowledgeBase => {
        const { permission, isPublished, ...rest } = kb;
        return rest;
      };

      return {
        mostRelevantKb: mostRelevantKnowledgeBase
          ? sanitizeKnowledgeBase(mostRelevantKnowledgeBase)
          : null, // 如果找不到，返回 null
        relatedKbs: relatedKnowledgeBases.map(sanitizeKnowledgeBase), // 返回去掉指定属性的知识库对象数组
      };
    } catch (error) {
      console.error("远程接口调用失败:", error);

      // 如果远程接口调用失败，抛出错误
      throw new Error("调用知识库调度服务失败，请稍后重试");
    }
  });
