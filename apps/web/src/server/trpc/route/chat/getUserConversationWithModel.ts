import { EntityManager } from "@mikro-orm/core";
import { ConversationList } from "src/server/db/entities/conversationList";
import { authProcedure } from "src/server/trpc/procedure/base";
import { forkEntityManager } from "src/utils/getOrm";
import { z } from "zod";

interface userDirectModelConversation {
  id: string;
  name: string;
  apiKey: string;
  dialogID: string | undefined;
  llmId: string | null;
  isDirectModelConversation: boolean;
  createTime: Date;
  updateTime: Date;
  isFavorite: boolean;
  count: number;
}

// 定义输入模式（无需额外参数）
export const GetUserDirectModelConversationsSchema = z.object({});

// 获取用户所有与大模型相关的对话
export const getUserDirectModelConversations = authProcedure
  .meta({
    openapi: {
      method: "GET",
      path: "/conversations/direct-model",
      tags: ["conversation"],
      summary: "获取用户所有与大模型相关的对话",
    },
  })
  .input(GetUserDirectModelConversationsSchema)
  .query(async ({ ctx: { user } }) => {
    const em: EntityManager = await forkEntityManager();

    // 查询用户所有与大模型相关的对话（knowledgeBaseId 为 null 且 isDirectModelConversation 为 true）
    const conversations = await em.find(ConversationList, {
      knowledgeBaseId: null, // 仅查找 knowledgeBaseId 为 null 的记录
      userId: user.id,
      isDirectModelConversation: true, // 仅查找直接与大模型对话的记录
    });

    // 格式化返回数据
    const conversationData = conversations
      .filter((conversation) => conversation.remoteConversationId !== undefined && conversation.apiKey !== undefined)
      .map((conversation) => ({
        id: conversation.remoteConversationId!, // 返回对话的远程 ID
        name: conversation.conversationName, // 返回对话名称
        apiKey: conversation.apiKey!, // 返回 API Key
        dialogID: conversation.dialogID, // 返回对话唯一标识符（可选）
        llmId: conversation.llmId || null, // 返回大模型 ID（如果存在）
        isDirectModelConversation: conversation.isDirectModelConversation, // 是否直接与大模型对话
        createTime: conversation.createTime ?? new Date(),
        updateTime: conversation.updateTime ?? new Date(),
        isFavorite: conversation.isFavorite, // 是否被标记为收藏
      }));

    let finalData: userDirectModelConversation[] = [];
    // 仅在用户存在与大模型相关的对话时，查询消息数量
    if (conversationData.length) {
      const conversationIds = conversationData.map((data) => data.id);

      const sql = `
      SELECT conversation_id AS conversationId, COUNT(*) AS count
      FROM user_conversations
      WHERE conversation_id IN (${conversationIds.map(() => "?").join(",")})
      GROUP BY conversation_id
    `;

      const rows = await em.getConnection().execute(sql, conversationIds);

      // 转 Map 方便组合
      const countsMap = new Map<string, number>();
      rows.forEach((row: any) => countsMap.set(row.conversationId, row.count));

      // 保证所有 conversationId 都有返回
      finalData = conversationData.map((data) => ({
        ...data,
        count: countsMap.get(data.id) ?? 0,
      }));
    }

    return {
      status: "success",
      data: finalData,
    };
  });
