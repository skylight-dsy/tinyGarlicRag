import { message as antMessage } from "antd";
import type { Dispatch, MutableRefObject, ReactNode, SetStateAction } from "react";
import type { History,Message } from "src/models/message";
import type { SanitizedKnowledgeBase } from "src/server/trpc/route/user/getRecommendKnowledge";
import type { Conversation, KnowledgeBase } from "src/types/knowledgeBase";
import { getConversationById } from "src/utils/chat/findChat";

import { handleSendMessageByType } from "./handleSendMessageByType";
import { isDirectModelConversation } from "./isDirectModelConversations";
// mutation 类型声明
interface MutateAsyncFn<Params, Result> {
  mutateAsync: (params: Params) => Promise<Result>;
}

export interface HandleSendMessageDeps {
  chatState: {
    inputValue: string;
    setInputValue: Dispatch<SetStateAction<string>>;
    messages: Map<string, Message[]>;
    setMessages: Dispatch<SetStateAction<Map<string, Message[]>>>;
    updateMessages: (conversationId: string, newMessages: Message[]) => void;
    appendMessage: (conversationId: string, newMessage: Message) => void;
    isPaused: boolean;
    setIsPaused: Dispatch<SetStateAction<boolean>>;
    isPausedRef: MutableRefObject<boolean>;
    isFaqVisible: boolean;
    setIsFaqVisible: Dispatch<SetStateAction<boolean>>;
    isSidebarCollapsed: boolean;
    setIsSidebarCollapsed: Dispatch<SetStateAction<boolean>>;
    selectedKnowledgeBase: number | null;
    setSelectedKnowledgeBase: Dispatch<SetStateAction<number | null>>;
    selectedConversationId: string | null;
    setSelectedConversationId: Dispatch<SetStateAction<string | null>>;
    uploadedFiles: any[]; // 可细化为 UploadFile[]，如有类型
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
    isLoading: boolean;
    setIsLoading: Dispatch<SetStateAction<boolean>>;
    isProcessing: boolean;
    setIsProcessing: Dispatch<SetStateAction<boolean>>;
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
    abortControllerRef: MutableRefObject<AbortController | null>;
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
      fileNames?: { fileName: string;url?: string | undefined }[];
    }) => Promise<{
      id: number;
      message: string;
      status: string;
    }>;
  };

  putSpeed: MutateAsyncFn<any, any>; // 可细化
  putNoAnswer: MutateAsyncFn<any, any>; // 可细化

  allConversationsRefetch: () => void;
  abortControllerRef: MutableRefObject<AbortController | null>;
  isPausedRef: MutableRefObject<boolean>;
  envVariables: Record<string, string>;

  handleCreateReport: (params: { query: string; domain?: string;
    llmId?: string; conversationId: string }) => Promise<any>;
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
    abortControllerRef,
    isPausedRef,
    envVariables,
    handleCreateReport,
    handleNewReportConversation,
    createConversation,
    renameConversation,
    putQuestion,
    putSpeed,
    putNoAnswer,
  } = deps;

  if (chatState.uploadedFiles.some((f: any) => f.status !== "done")) {
    antMessage.warning("请等待文件解析完成");
    return;
  }

  if (!text.trim()) {
    antMessage.warning("不能发送空消息哦");
    return;
  }

  if (chatState.isKnowledgeSearch) {
    chatState.setInputValue("");
    chatState.setIsLoadingRecommend(true); // 开始推荐时设置加载状态为 true
    chatState.setRecommendedText(text); // 设置推荐文本
    const result = await recommendKnowledgeBase.mutateAsync({
      query: text,
      knowledgeIds: chatState.knowledgeBases.map((kb: any) => kb.id.toString()),
    });
    chatState.setIsLoadingRecommend(false); // 推荐完成后设置加载状态为 false
    // 如果推荐结果有值，则渲染推荐的知识库并终止后续操作
    if (result.relatedKbs) {
      if (chatState.showReport) {
        chatState.setRecommendedKnowledgeBases(null);
        return;
      }
      chatState.setRecommendedKnowledgeBases(result.relatedKbs);
      return; // 终止后续会话操作
    }
  } else {
    chatState.setRecommendedKnowledgeBases(null);
  }
  let apiKey: string | undefined = undefined;

  // 如果没有选中会话 ID，自动创建新会话
  if (conversationId === null) {
    let result;
    try {
      if (chatState.showReport) {
      // 创建智慧报告专属对话
        result = await handleNewReportConversation("智慧报告对话", chatState.modelName);
      } else if (chatState.selectedKnowledgeBase === null) {
      // 没有选中知识库时，直接与大模型对话
        result = await handleNewDirectModelConversation(text);
      } else {
      // 普通知识库对话
        result = await createConversation.mutateAsync({
          conversationName: "新的对话",
          knowledgeBaseId: chatState.selectedKnowledgeBase,
          llm_id: chatState.modelName,
        });
      }

      conversationId = result.conversationId; // 使用新创建的会话 ID
      chatState.setSelectedConversationId(conversationId); // 设置当前选中的会话
      apiKey = result.apiKey || result.token; // 获取会话的 API Key

      // 更新知识库的对话列表（仅普通知识库对话时需要，智慧报告已在 handleNewReportConversation 里同步了）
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
      return; // 终止后续操作
    }
  }
  const currentMessages = chatState.messages.get(conversationId || "") || [];
  // 检查是否为直接与大模型对话
  const isDirectModel = isDirectModelConversation(
    chatState.selectedConversationId,
    chatState.directModelConversations,
    chatState.knowledgeBases,
    chatState.selectedKnowledgeBase,
  );
  const history: History[] = currentMessages
    .filter((msg: any) => msg.sender !== "loading")
    .map((msg: any) => ({
      role: msg.sender === "user" ? "user" : "assistant",
      content: msg.text,
    }));

  const currentConversation = getConversationById(
    chatState.selectedConversationId,
    chatState.knowledgeBases,
    chatState.directModelConversations,
  );
  await handleSendMessageByType({
    text,
    isDirectModelConversation: isDirectModel,
    isProcessing: chatState.isProcessing,
    setIsLoading: chatState.setIsLoading,
    setIsProcessing: chatState.setIsProcessing,
    setInputValue: chatState.setInputValue,
    isPausedRef,
    updateMessagesCallback: (updateCallback: any) => {
      // 更新特定对话的消息列表
      chatState.setMessages((prevConversations: any) => {
        const updatedMessages = updateCallback(currentMessages);
        return new Map(prevConversations.set(conversationId || "", updatedMessages));
      });
    },
    currentMessages,
    setIsFaqVisible: chatState.setIsFaqVisible,
    abortControllerRef,
    scrollToBottom: () => {
      requestAnimationFrame(() => {
        window.scrollTo({
          top: document.body.scrollHeight,
          behavior: "smooth",
        });
      });
    },
    setIsPaused: chatState.setIsPaused,
    knowledgeBases: chatState.knowledgeBases,
    selectedKnowledgeBase: chatState.selectedKnowledgeBase,
    putQuestion,
    putSpeed,
    putNoAnswer,
    conversationId: conversationId ?? "",
    apiKey: apiKey ?? " ",
    history,
    model: chatState.modelName, // 模型名称
    setKnowledgeBases: chatState.setKnowledgeBases,
    renameConversation,
    setDirectModelConversations: chatState.setDirectModelConversations,
    setUploadedFiles: chatState.setUploadedFiles,
    uploadedFiles: chatState.uploadedFiles,
    uploadResult: chatState.uploadResult,
    showReport: chatState.showReport,
    handleCreateReport: handleCreateReport,
  });
  // 重新获取对话数据
  allConversationsRefetch();
}
