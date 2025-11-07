import { History,Message } from "src/models/message";
import { Conversation, KnowledgeBase } from "src/types/knowledgeBase";
import { handleSend } from "src/utils/chat/chatHandler";
import { handleSendWithModel } from "src/utils/chat/chatHandlerWithModel";
import { handleSendReportMessage } from "src/utils/chat/handleSendReportMessage";

export const handleSendMessageByType = async ({
  text,
  isDirectModelConversation,
  isProcessing,
  setIsLoading,
  setIsProcessing,
  setInputValue,
  isPausedRef,
  updateMessagesCallback,
  currentMessages,
  setIsFaqVisible,
  abortControllerRef,
  scrollToBottom,
  setIsPaused,
  knowledgeBases,
  selectedKnowledgeBase,
  putQuestion,
  putSpeed,
  putNoAnswer,
  conversationId,
  apiKey,
  history,
  model,
  setKnowledgeBases,
  renameConversation,
  setDirectModelConversations,
  setUploadedFiles,
  uploadedFiles,
  uploadResult,
  showReport,
  handleCreateReport,
}: {
  text: string;
  isDirectModelConversation: boolean;
  isProcessing: boolean;
  setIsLoading: (isLoading: boolean) => void;
  setIsProcessing: (isProcessing: boolean) => void;
  setInputValue: (value: string) => void;
  isPausedRef: React.MutableRefObject<boolean>;
  updateMessagesCallback: (callback: (prevMessages: Message[]) => Message[]) => void;
  currentMessages: Message[];
  setIsFaqVisible: (isVisible: boolean) => void;
  abortControllerRef: React.MutableRefObject<AbortController | null>;
  scrollToBottom: () => void;
  setIsPaused: (isPaused: boolean) => void;
  knowledgeBases: KnowledgeBase[];
  selectedKnowledgeBase: number | null;
  putQuestion: any;
  putSpeed: any;
  putNoAnswer: any;
  conversationId: string;
  apiKey: string;
  history: History[];
  model: string;
  setKnowledgeBases: React.Dispatch<React.SetStateAction<KnowledgeBase[]>>
  renameConversation: any;
  setDirectModelConversations: React.Dispatch<React.SetStateAction<Conversation[]>>,
  setUploadedFiles: React.Dispatch<React.SetStateAction<any[]>>,
  uploadedFiles: any[],
  uploadResult: string[],
  showReport: boolean;
  handleCreateReport: ({ query, domain, llmId }: {
    query: string;
    domain?: string;
    llmId?: string;
    conversationId: string;
  }) => Promise<{
    outline: {
      title: string;
      sections: {
        title: string;
        content: string;
      }[];
    }[];
  } | undefined>;
}) => {
  // 报告模式优先
  if (showReport) {
    await handleSendReportMessage({
      text,
      setIsLoading,
      setIsProcessing,
      setInputValue,
      setIsFaqVisible,
      setIsPaused,
      updateMessagesCallback,
      handleCreateReport,
      putQuestion,
      conversationId,
      model,
      scrollToBottom,
      currentMessages,
      renameConversation,
      setKnowledgeBases,
    });
    return;
  }

  if (isDirectModelConversation) {
    // 如果是直接与大模型对话，调用 handleSendWithModel
    await handleSendWithModel(
      text,
      isProcessing,
      setIsLoading,
      setIsProcessing,
      setInputValue,
      isPausedRef,
      updateMessagesCallback,
      currentMessages,
      setIsFaqVisible,
      abortControllerRef,
      scrollToBottom,
      setIsPaused,
      "大模型对话", // 直接与大模型对话时的默认知识库名称
      putQuestion,
      putSpeed,
      putNoAnswer,
      conversationId,
      apiKey,
      history,
      model,
      renameConversation,
      setKnowledgeBases,
      setDirectModelConversations,
      setUploadedFiles,
      uploadResult,
      uploadedFiles,
    );
  } else {
    // 如果是知识库相关对话，调用默认的 handleSend
    await handleSend(
      text,
      isProcessing,
      setIsLoading,
      setIsProcessing,
      setInputValue,
      isPausedRef,
      updateMessagesCallback,
      currentMessages,
      setIsFaqVisible,
      abortControllerRef,
      scrollToBottom,
      setIsPaused,
      knowledgeBases.find((kb) => kb.id === selectedKnowledgeBase)?.name ?? "",
      putQuestion,
      putSpeed,
      putNoAnswer,
      conversationId,
      apiKey ?? knowledgeBases
        .find((kb) => kb.id === selectedKnowledgeBase)
        ?.conversations.find((conv) => conv.id === conversationId)?.apiKey ?? "",
      history,
      renameConversation,
      setKnowledgeBases,
      setUploadedFiles,
      uploadedFiles,
      uploadResult,
    );
  }
};
