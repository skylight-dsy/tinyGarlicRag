import { message as antMessage } from "antd";
import { useEffect,useState } from "react";
import { trpc } from "src/server/trpc/api";
import { KnowledgeBase } from "src/types/knowledgeBase";
import { Conversation } from "src/types/knowledgeBase";

export function useConversations(knowledgeBases: KnowledgeBase[]) {
  const [selectedConversationId, setSelectedConversationId] = useState<string | null>(null);

  // 获取知识库下所有会话
  const {
    data: allConversationsData,
    status: allConversationsStatus,
    error: allConversationsError,
    refetch: allConversationsRefetch,
  } = trpc.chat.getUserConversationsInKnowledgeBase.useQuery(
    { knowledgeBaseId: knowledgeBases.map((kb) => kb.id) },
  );

  // 直接与大模型对话
  const [directModelConversations, setDirectModelConversations] = useState<Conversation[]>([]);
  const { data: directModelConversationsData, status: directModelConversationsStatus } =
    trpc.chat.getUserDirectModelConversations.useQuery({
      onSuccess: (data) => setDirectModelConversations(data.data),
      onError: () => antMessage.error("加载直接与大模型对话失败"),
    });

  useEffect(() => {
    if (directModelConversationsStatus === "success" && directModelConversationsData) {
      setDirectModelConversations(directModelConversationsData.data);
    }
  }, [directModelConversationsData, directModelConversationsStatus]);

  // 更新 knowledgeBases 里的 conversations
  useEffect(() => {
    if (allConversationsStatus === "success" && allConversationsData) {
      // 这里需要在父组件合并 knowledgeBases 和 conversations
      // 可以返回 allConversationsData 让父组件合并
    } else if (allConversationsStatus === "error" && allConversationsError) {
      antMessage.error("加载对话失败：" + allConversationsError.message);
    }
  }, [allConversationsData, allConversationsStatus, allConversationsError]);

  return {
    selectedConversationId,
    setSelectedConversationId,
    directModelConversations,
    setDirectModelConversations,
    allConversationsData,
    allConversationsRefetch,
  };
}
