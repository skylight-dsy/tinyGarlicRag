import { message as antMessage } from "antd";
import type { Dispatch, MutableRefObject, ReactNode, SetStateAction } from "react";
import type { History, Message } from "src/models/message";
import type { SanitizedKnowledgeBase } from "src/server/trpc/route/user/getRecommendKnowledge";
import type { Conversation, KnowledgeBase } from "src/types/knowledgeBase";

import { handleSendMessageByType } from "./handleSendMessageByType";
import { isDirectModelConversation } from "./isDirectModelConversations";

// mutation 类型声明
interface MutateAsyncFn<Params, Result> {
  mutateAsync: (params: Params) => Promise<Result>;
}

export interface HandleSendMessageDeps {
  chatState: {
    inputValue: string;
    setInputValue: (valueOrUpdater: string | ((prev: string) => string)) => void;
    messages: Map<string, Message[]>;
    setMessages: Dispatch<SetStateAction<Map<string, Message[]>>>;
    updateMessages: (conversationId: string, newMessages: Message[]) => void;
    appendMessage: (conversationId: string, newMessage: Message) => void;

    isLoading: boolean;
    setIsLoading: (conversationId: string, loading: boolean) => void;
    isProcessing: boolean;
    setIsProcessing: (conversationId: string, processing: boolean) => void;
    isConversationLoading: (conversationId: string) => boolean;
    isConversationProcessing: (conversationId: string) => boolean;
    loadingMap: Map<string, boolean>;
    processingMap: Map<string, boolean>;

    isPaused: boolean;
    setIsPaused: (conversationId: string, paused: boolean) => void;
    isPausedRef: (conversationId: string) => boolean;
    pausedMap: Map<string, boolean>;

    getAbortController: (conversationId: string) => AbortController | null;
    setAbortController: (conversationId: string, controller: AbortController | null) => void;

    // 上下文 cutoff：小于该下标的历史消息不会作为上下文发给大模型
    getContextCutoff: (conversationId: string) => number;
    setContextCutoff: (conversationId: string, cutoffIndex: number) => void;

    isFaqVisible: boolean;
    setIsFaqVisible: Dispatch<SetStateAction<boolean>>;
    isSidebarCollapsed: boolean;
    setIsSidebarCollapsed: Dispatch<SetStateAction<boolean>>;
    selectedKnowledgeBase: number | null;
    setSelectedKnowledgeBase: Dispatch<SetStateAction<number | null>>;
    selectedConversationId: string | null;
    setSelectedConversationId: Dispatch<SetStateAction<string | null>>;
    uploadedFiles: any[];
    setUploadedFiles: Dispatch<SetStateAction<any[]>>;
    uploadResult: string[];
    setUploadResult: Dispatch<SetStateAction<string[]>>;
    recommendedKnowledgeBases: SanitizedKnowledgeBase[] | null;
    setRecommendedKnowledgeBases: Dispatch<SetStateAction<SanitizedKnowledgeBase[] | null>>;
    isLoadingRecommend: boolean;
    setIsLoadingRecommend: Dispatch<SetStateAction<boolean>>;
    recommendedText: string | null;
    setRecommendedText: Dispatch<SetStateAction<string | null>>;
    knowledgeBases: KnowledgeBase[];
    setKnowledgeBases: Dispatch<SetStateAction<KnowledgeBase[]>>;
    directModelConversations: Conversation[];
    setDirectModelConversations: Dispatch<SetStateAction<Conversation[]>>;
    activeKnowledgeBase: KnowledgeBase | null;
    setActiveKnowledgeBase: Dispatch<SetStateAction<KnowledgeBase | null>>;
    showChatWithAgent: boolean;
    setShowChatWithAgent: Dispatch<SetStateAction<boolean>>;
    isConversationSidebarVisible: boolean;
    setIsConversationSidebarVisible: Dispatch<SetStateAction<boolean>>;
    isKnowledgeSearch: boolean;
    setIsKnowledgeSearch: Dispatch<SetStateAction<boolean>>;
    modelName: string;
    setModelName: Dispatch<SetStateAction<string>>;
    expanded: string | null;
    setExpanded: Dispatch<SetStateAction<string | null>>;
    hoveredCodeBlock: number | null;
    setHoveredCodeBlock: Dispatch<SetStateAction<number | null>>;
    isModalVisible: boolean;
    setIsModalVisible: Dispatch<SetStateAction<boolean>>;
    copyIcons: Record<number, ReactNode>;
    setCopyIcons: Dispatch<SetStateAction<Record<number, ReactNode>>>;
    queuedMessages: Message[];
    setQueuedMessages: Dispatch<SetStateAction<Message[]>>;
    showReport: boolean;
    setShowReport: Dispatch<SetStateAction<boolean>>;
  };

  recommendKnowledgeBase: MutateAsyncFn<
    { query: string; knowledgeIds: string[] },
    { relatedKbs?: any }
  >;

  handleNewDirectModelConversation: (
    text: string
  ) => Promise<{
    conversationId: string;
    apiKey: string;
    [key: string]: any;
  } | null>;

  handleNewReportConversation: (
    conversationName?: string,
    llmId?: string
  ) => Promise<{
    conversationId: string;
    token: string;
    dialogID: string;
    llmId: string;
    createTime: Date;
    status: string;
    message: string;
    knowledgeBaseId: number;
    isDirectModelConversation: boolean;
  } | null>;

  createConversation: MutateAsyncFn<
    {
      conversationName: string;
      knowledgeBaseId: number;
      llm_id: string;
    },
    {
      conversationId: string;
      token: string;
      dialogID: string;
      isDirectModelConversation: boolean;
      llmId: string;
      createTime: Date;
      status: string;
      message: string;
    }
  >;

  renameConversation: MutateAsyncFn<
    { conversationId: string; newName: string },
    { status: string; message: string }
  >;

  putQuestion: {
    mutateAsync: (params: {
      question: string;
      answer: string;
      knowledgeBaseName: string;
      conversationId: string;
      think?: string;
      thinkTime?: number;
      docs?: any[];
      fileNames?: { fileName: string; url?: string | undefined }[];
    }) => Promise<{
      id: number;
      message: string;
      status: string;
    }>;
  };

  putSpeed: MutateAsyncFn<any, any>;
  putNoAnswer: MutateAsyncFn<any, any>;

  allConversationsRefetch: () => void;
  envVariables: Record<string, string>;

  handleCreateReport: (params: {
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

  scrollToBottom: () => void;
}

export async function handleMessage(
  text: string,
  tem: number,
  conversationId: string | null,
  deps: HandleSendMessageDeps,
) {
  const {
    chatState,
    recommendKnowledgeBase,
    handleNewDirectModelConversation,
    allConversationsRefetch,
    handleCreateReport,
    handleNewReportConversation,
    createConversation,
    renameConversation,
    putQuestion,
    putSpeed,
    putNoAnswer,
    scrollToBottom,
  } = deps;

  if (chatState.uploadedFiles.some((f: any) => f.status !== "done")) {
    antMessage.warning("请等待文件解析完成");
    return;
  }

  if (!text.trim()) {
    antMessage.warning("不能发送空消息哦");
    return;
  }

  // 知识库搜索逻辑
  if (chatState.isKnowledgeSearch) {
    chatState.setInputValue("");
    chatState.setIsLoadingRecommend(true);
    chatState.setRecommendedText(text);
    const result = await recommendKnowledgeBase.mutateAsync({
      query: text,
      knowledgeIds: chatState.knowledgeBases.map((kb: any) => kb.id.toString()),
    });
    chatState.setIsLoadingRecommend(false);
    if (result.relatedKbs) {
      if (chatState.showReport) {
        chatState.setRecommendedKnowledgeBases(null);
        return;
      }
      chatState.setRecommendedKnowledgeBases(result.relatedKbs);
      return;
    }
  } else {
    chatState.setRecommendedKnowledgeBases(null);
  }

  let apiKey: string | undefined = undefined;
  let currentConversationId = conversationId;
  let isNewDirectModelConversation = false;

  // 如果没有选中会话 ID，自动创建新会话
  if (currentConversationId === null) {
    let result;
    try {
      if (chatState.showReport) {
        result = await handleNewReportConversation("智慧报告对话", chatState.modelName);
      } else if (chatState.selectedKnowledgeBase === null) {
        result = await handleNewDirectModelConversation(text);
        isNewDirectModelConversation = true;
      } else {
        result = await createConversation.mutateAsync({
          conversationName: "新的对话",
          knowledgeBaseId: chatState.selectedKnowledgeBase,
          llm_id: chatState.modelName,
        });
      }

      currentConversationId = result.conversationId;
      chatState.setSelectedConversationId(currentConversationId);
      apiKey = result.apiKey || result.token;

      if (!chatState.showReport && chatState.selectedKnowledgeBase !== null) {
        chatState.setKnowledgeBases((prevKnowledgeBases: any[]) =>
          prevKnowledgeBases.map((kb) =>
            kb.id === chatState.selectedKnowledgeBase
              ? {
                ...kb,
                conversations: [
                  {
                    id: result.conversationId,
                    name: "新的对话",
                    apiKey: result.apiKey || result.token,
                    dialogID: result.dialogId || result.dialogID,
                    isDirectModelConversation: result.isDirectModelConversation,
                    llmId: result.llmId,
                    createTime: result.createTime,
                  },
                  ...kb.conversations,
                ],
              }
              : kb,
          ),
        );
      }
    } catch (error: any) {
      antMessage.error("新建对话失败：" + error.message);
      return;
    }
  }

  // 确保有会话ID
  if (!currentConversationId) {
    antMessage.error("无法获取会话ID");
    return;
  }

  // 检查该会话是否正在处理中
  if (chatState.isConversationProcessing(currentConversationId)) {
    const lastQueued = chatState.queuedMessages[chatState.queuedMessages.length - 1];
    if (!lastQueued || lastQueued.text !== text) {
      chatState.setQueuedMessages((prev) => [
        ...prev,
        { sender: "user" as const, text, isEnd: true, isEditing: false, fileNames: []},
      ]);
      antMessage.info("当前会话正在处理中，消息已加入队列");
    }
    return;
  }

  const currentMessages = chatState.messages.get(currentConversationId) || [];

  const isDirectModel = isNewDirectModelConversation || isDirectModelConversation(
    currentConversationId,
    chatState.directModelConversations,
    chatState.knowledgeBases,
    chatState.selectedKnowledgeBase,
  );

  // 应用上下文 cutoff：用户若点击过「清除上下文记忆」，则仅把 cutoff 之后新增的消息作为上下文
  const contextCutoff = chatState.getContextCutoff(currentConversationId);
  const effectiveMessages = contextCutoff > 0
    ? currentMessages.slice(contextCutoff)
    : currentMessages;

  const history: History[] = effectiveMessages
    .filter((msg: any) => msg.sender !== "loading")
    .map((msg: any) => ({
      role: msg.sender === "user" ? "user" : "assistant",
      content: msg.text,
    }));

  // Reset paused state before starting a new send (user may have paused a previous message)
  chatState.setIsPaused(currentConversationId, false);

  const abortController = new AbortController();
  chatState.setAbortController(currentConversationId, abortController);

  // Use a getter so the streaming loop always reads the live paused state
  const isPausedRefForConversation: MutableRefObject<boolean> = {
    get current() {
      return chatState.isPausedRef(currentConversationId);
    },
    set current(_: boolean) {},
  };

  const setIsLoadingWrapper: Dispatch<SetStateAction<boolean>> = (value) => {
    if (typeof value === "function") {
      const currentLoading = chatState.isConversationLoading(currentConversationId);
      chatState.setIsLoading(currentConversationId, value(currentLoading));
    } else {
      chatState.setIsLoading(currentConversationId, value);
    }
  };

  const setIsProcessingWrapper: Dispatch<SetStateAction<boolean>> = (value) => {
    if (typeof value === "function") {
      const currentProcessing = chatState.isConversationProcessing(currentConversationId);
      chatState.setIsProcessing(currentConversationId, value(currentProcessing));
    } else {
      chatState.setIsProcessing(currentConversationId, value);
    }
  };

  const setIsPausedWrapper: Dispatch<SetStateAction<boolean>> = (value) => {
    if (typeof value === "function") {
      const currentPaused = chatState.pausedMap.get(currentConversationId) ?? false;
      chatState.setIsPaused(currentConversationId, value(currentPaused));
    } else {
      chatState.setIsPaused(currentConversationId, value);
    }
  };

  const convId = currentConversationId;

  try {
    await handleSendMessageByType({
      text,
      isDirectModelConversation: isDirectModel,
      isProcessing: chatState.isConversationProcessing(convId),
      setIsLoading: setIsLoadingWrapper,
      setIsProcessing: setIsProcessingWrapper,
      setInputValue: chatState.setInputValue,
      isPausedRef: isPausedRefForConversation,
      updateMessagesCallback: (updateCallback: (prevMessages: Message[]) => Message[]) => {
        chatState.setMessages((prevConversations: Map<string, Message[]>) => {
          const newMap = new Map(prevConversations);
          const currentMsgs = newMap.get(convId) || [];
          const updatedMessages = updateCallback(currentMsgs);
          newMap.set(convId, updatedMessages);
          return newMap;
        });
      },
      currentMessages,
      setIsFaqVisible: chatState.setIsFaqVisible,
      abortController,
      scrollToBottom,
      setIsPaused: setIsPausedWrapper,
      knowledgeBases: chatState.knowledgeBases,
      selectedKnowledgeBase: chatState.selectedKnowledgeBase,
      putQuestion,
      putSpeed,
      putNoAnswer,
      conversationId: convId,
      apiKey: apiKey ?? " ",
      history,
      model: chatState.modelName,
      setKnowledgeBases: chatState.setKnowledgeBases,
      renameConversation,
      setDirectModelConversations: chatState.setDirectModelConversations,
      setUploadedFiles: chatState.setUploadedFiles,
      uploadedFiles: chatState.uploadedFiles,
      uploadResult: chatState.uploadResult,
      showReport: chatState.showReport,
      handleCreateReport: handleCreateReport,
    });
  } finally {
    chatState.setAbortController(convId, null);
  }

  allConversationsRefetch();
}
