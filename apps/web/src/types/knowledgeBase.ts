export interface Conversation {
  id: string; // 对话的唯一标识符（远程返回的 ID）
  name: string; // 对话名称
  apiKey: string; // API Key
  dialogID: string | undefined; // 对话的唯一标识符（可选）
  llmId: string | null; // 大模型的 ID（可选）
  isDirectModelConversation: boolean; // 是否直接与大模型对话
  createTime: Date
}

export interface KnowledgeBase {
  id: number; // 智能体的唯一标识符
  name: string; // 智能体名称
  description?: string | undefined; // 智能体描述
  coverImage?: string | undefined; // 智能体封面图片
  conversations: Conversation[]; // 对应的对话列表
  createTime: Date
}
