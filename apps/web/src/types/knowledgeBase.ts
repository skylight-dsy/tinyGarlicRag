import { KnowledgeBaseData } from "src/server/trpc/route/chat/getAvailableKnowLedge";

export interface Conversation {
  id: string; // 对话的唯一标识符（远程返回的 ID）
  name: string; // 对话名称
  apiKey: string; // API Key
  dialogID: string | undefined; // 对话的唯一标识符（可选）
  llmId: string | null; // 大模型的 ID（可选）
  isDirectModelConversation: boolean; // 是否直接与大模型对话
  createTime: Date;
  updateTime: Date;
  isFavorite: boolean; // 是否被标记为收藏
  count?: number // 对话消息数量
}

export type KnowledgeBase = KnowledgeBaseData & {
  conversations: Conversation[]; // 添加 conversations 属性
};
