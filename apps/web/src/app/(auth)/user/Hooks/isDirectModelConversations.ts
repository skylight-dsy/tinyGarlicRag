import { Conversation, KnowledgeBase } from "src/types/knowledgeBase";

/**
 * 判断是否为与大模型直接对话
 * @param selectedConversationId 当前选中的对话 ID
 * @param directModelConversations 与大模型直接对话的列表
 * @param knowledgeBases 知识库列表
 * @returns 是否为与大模型直接对话
 */
export function isDirectModelConversation(
  selectedConversationId: string | null,
  directModelConversations: Conversation[],
  knowledgeBases: KnowledgeBase[],
): boolean {
  if (!selectedConversationId) return true;

  // 检查是否在 directModelConversations 中
  const directModelConv = directModelConversations.find(
    (conv) => conv.id === selectedConversationId,
  );
  if (directModelConv) return true;

  // 检查是否在 knowledgeBases 的 conversations 中
  for (const kb of knowledgeBases) {
    const kbConv = kb.conversations.find(
      (conv) => conv.id === selectedConversationId && conv.isDirectModelConversation,
    );
    if (kbConv) return true;
  }

  return false;
}
