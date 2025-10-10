import { getReportConversationSummaryUrl } from "src/utils/fetchUrls";

/**
 * 智慧报告对话生成标题并自动重命名
 * @param conversationId 会话ID
 * @param question 用户首次提问（或其他可用的内容）
 * @param renameConversation 你的trpc重命名mutation
 * @param setKnowledgeBases (可选)用于本地刷新知识库会话标题
 * @param setDirectModelConversations (可选)用于大模型对话
 */
export const handleAutoRenameReportConversation = async (
  conversationId: string,
  question: string,
  renameConversation: { mutateAsync: (params: { conversationId: string; newName: string }) => Promise<any> },
  setKnowledgeBases?: React.Dispatch<React.SetStateAction<any[]>>,
  setDirectModelConversations?: React.Dispatch<React.SetStateAction<any[]>>,
) => {
  try {
    // 1. 调用后端接口生成标题
    const titleResponse = await fetch(getReportConversationSummaryUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ question, conversation: conversationId }),
    });

    const data = await titleResponse.json();

    if (titleResponse.ok && data.title) {
      // 2. 用trpc接口重命名
      await renameConversation.mutateAsync({
        conversationId,
        newName: data.title,
      });

      // 3. 本地同步会话名（可选）
      if (setKnowledgeBases) {
        setKnowledgeBases((prev) =>
          prev.map((kb) => ({
            ...kb,
            conversations: kb.conversations.map((conv: any) =>
              conv.id === conversationId ? { ...conv, name: data.title } : conv,
            ),
          })),
        );
      }
      if (setDirectModelConversations) {
        setDirectModelConversations((prev) =>
          prev.map((conv: any) =>
            conv.id === conversationId ? { ...conv, name: data.title } : conv,
          ),
        );
      }
    }
  } catch (error) {
    console.error("智慧报告生成标题失败:", error);
  }
};
