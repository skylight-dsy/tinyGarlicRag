// utils/conversationUtils.ts
import { Message } from "src/models/message";
import { Conversation, KnowledgeBase } from "src/types/knowledgeBase";
/**
 * 根据对话 ID 查找对话名称
 * @param conversationId - 目标对话的 ID
 * @param knowledgeBases - 所有知识库数据
 * @returns string - 找到的对话名称，找不到返回 "未找到对话"
 */
export const getConversationNameById = (conversationId: string | null, knowledgeBases: KnowledgeBase[]): string => {
  if (!conversationId) return ""; // 处理空值

  for (const kb of knowledgeBases) {
    const conversation = kb.conversations.find((conv) => conv.id === conversationId);
    if (conversation) {
      return conversation.name;
    }
  }

  return "未找到对话"; // 若找不到对应的对话
};


// 获取特定会话的消息
export const getMessages = (conversationId: string | null,messages: Map<string, Message[]>): Message[] => {
  if (!conversationId) return [];
  return messages.get(conversationId) || [];
};

export const getConversationById = (conversationId: string | null,
  knowledgeBases: KnowledgeBase[],directModelConversations: Conversation[]): Conversation | null => {
  if (!conversationId) return null; // 处理空值

  for (const kb of knowledgeBases) {
    const conversation = kb.conversations.find((conv) => conv.id === conversationId);
    if (conversation) {
      return conversation;
    }
  }
  // 如果在知识库中找不到，则在直接模型对话中查找
  for (const conversation of directModelConversations) {
    if (conversation.id === conversationId) {
      return conversation;
    }
  }
  return null; // 若找不到对应的对话
};
