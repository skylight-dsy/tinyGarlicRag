"use client";

import { MenuUnfoldOutlined } from "@ant-design/icons";
import { Button, Layout, message as antMessage, Watermark } from "antd";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import ChatWithAgentContainer from "src/app/(auth)/user/Components/ChatWithAgentContainer";
import KnowledgeBaseSidebar from "src/app/(auth)/user/Components/KnowledgeBaseSidebar/index";
import { Message } from "src/models/message";
import { trpc } from "src/server/trpc/api";
import { useUserStore } from "src/store/userStore";
import {
  assName,
  backgroundColor,
  buttonColor,
  fontColor,
  iconColor,
  textColor,
  titleColor,
} from "src/utils/chat/chatStyle";
import { getMessages } from "src/utils/chat/findChat";
import { createGlobalStyle } from "styled-components";

import MainChatArea from "./Components/MainChatArea";
import { useModelOptions } from "./Components/TextAreaWithButton/hooks/useModelOptions";
import { handleMessage } from "./Hooks/handleMessage";
import { useChatState } from "./Hooks/useChatState";
import { useConversationActions } from "./Hooks/useConversationActions";
import { useIsMobile } from "./Hooks/useIsMobile";
import { useMessageActions } from "./Hooks/useMessageActions";

export default function UserPage() {
  const chatState = useChatState();
  const isMobile = useIsMobile();
  const sidebarRef = useRef<{ handleKnowledgeBaseClick: (id: number) => void }>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const { username, envVariables } = useUserStore();

  const { selectOptions, getDefaultModelValue } = useModelOptions({
    envVariables,
    selectedKnowledgeBase: chatState.selectedKnowledgeBase,
    modelName: chatState.modelName,
    showReport: chatState.showReport,
  });

  const setAvailablePreferredModel = (value: string) => {
    const model = value && selectOptions.some((o) => o.value === value) ? value : getDefaultModelValue();
    chatState.setModelName(model);
  };

  // 初始化模型名
  useEffect(() => {
    setAvailablePreferredModel(chatState.xiaosuanPreferredModel);
  }, []);

  // ✅ 重命名为 isHistoryLoading，避免与 chatState.isConversationLoading 冲突
  const {
    data: conversationMessages,
    isFetching: isHistoryLoading,
  } = trpc.knowledge.getUserConversation.useQuery(
    { conversationId: chatState.selectedConversationId ?? "" },
    { enabled: !!chatState.selectedConversationId },
  );

  const [headerVisible, setHeaderVisible] = useState(true);

  const handleViewDetails = useCallback((id: number) => {
    const kb = chatState.knowledgeBases.find((kb) => kb.id === id);
    if (kb) {
      chatState.setActiveKnowledgeBase(kb);
    }
  }, [chatState.knowledgeBases, chatState.setActiveKnowledgeBase]);

  useEffect(() => {
    if (chatState.selectedConversationId) {
      chatState.setIsFaqVisible(false);
    } else {
      chatState.setIsFaqVisible(true);
    }

    if (conversationMessages?.data && chatState.selectedConversationId) {
      const formattedMessages: Message[] = conversationMessages.data.flatMap((conv) => [
        {
          sender: "user",
          text: conv.question,
          isEnd: true,
          isEditing: false,
          fileNames: conv.fileNames ?? [],
        },
        {
          id: conv.id,
          sender: "assistant",
          text: conv.answer,
          isEnd: true,
          think: conv.think ?? "",
          thinkTime: conv.thinkTime ?? undefined,
          feedbackGiven: conv.disliked !== null && conv.disliked !== undefined,
          disliked: conv.disliked ?? undefined,
          docs: conv.docs?.map((doc) => ({
            ...doc,
            kb_name: doc.kb_name ?? undefined,
          })),
          report: conv.report ?? undefined,
        },
      ]);

      chatState.updateMessages(chatState.selectedConversationId, formattedMessages);

      if (formattedMessages.length !== 0) {
        chatState.setIsFaqVisible(false);
      }
    }
  }, [conversationMessages, chatState.selectedConversationId]);

  const prevSelectedKnowledgeBaseRef = useRef<number | null>(null);

  useEffect(() => {
    if (chatState.selectedKnowledgeBase === prevSelectedKnowledgeBaseRef.current) {
      return;
    }
    prevSelectedKnowledgeBaseRef.current = chatState.selectedKnowledgeBase;

    if (chatState.selectedKnowledgeBase) {
      const kb = chatState.knowledgeBases.find((kb) => kb.id === chatState.selectedKnowledgeBase);
      if (kb && kb.name === "智慧报告") {
        chatState.setShowReport(true);
        chatState.setSelectedConversationId(null);
        chatState.setShowChatWithAgent(false);
        chatState.setFullReportVisible(false);
        chatState.setIsKnowledgeSearch(false);
        setAvailablePreferredModel(chatState.reportPreferredModel);
      } else {
        setAvailablePreferredModel(chatState.agentPreferredModel);
      }
      if (chatState.selectedConversationId) {
        chatState.setIsFaqVisible(false);
      } else {
        chatState.setIsFaqVisible(true);
      }
    } else {
      setAvailablePreferredModel(chatState.xiaosuanPreferredModel);
    }
  }, [chatState.selectedKnowledgeBase, chatState.reportPreferredModel,
    chatState.agentPreferredModel, chatState.xiaosuanPreferredModel,
  ]);

  const scrollToBottom = useCallback(() => {
    requestAnimationFrame(() => {
      messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    });
  }, []);

  useEffect(() => {
    if (chatState.isLoadingRecommend ||
      (chatState.recommendedKnowledgeBases && chatState.recommendedKnowledgeBases.length > 0)) {
      if (chatState.isLoadingRecommend) {
        chatState.setIsFaqVisible(false);
      }
    }
  }, [chatState.isLoadingRecommend, chatState.recommendedKnowledgeBases]);

  const putQuestion = trpc.knowledge.saveUserConversation.useMutation();
  const putSpeed = trpc.chat.createTokenSpeedEntry.useMutation();
  const renameConversation = trpc.chat.renameConversation.useMutation();
  const putNoAnswer = trpc.chat.createUnansweredQuestion.useMutation();
  const recommendKnowledgeBase = trpc.user.scheduleKnowledge.useMutation();
  const createConversation = trpc.chat.createConversation.useMutation();

  const { data: knowledgeBaseData, status: knowledgeBaseStatus } = trpc.chat.getUserAccessibleKnowledgeBases.useQuery(
    undefined,
    { staleTime: Infinity, cacheTime: Infinity },
  );

  const {
    data: KnowledgeBaseConversationsData,
    status: KnowledgeBaseConversationsStatus,
    error: KnowledgeBaseConversationsError,
    refetch: KnowledgeBaseConversationsRefetch,
  } = trpc.chat.getUserConversationsInKnowledgeBase.useQuery({
    knowledgeBaseId: chatState.knowledgeBases.map((kb) => kb.id),
  });

  const {
    data: directModelConversationsData,
    status: directModelConversationsStatus,
    refetch: directModelConversationsRefetch,
  } = trpc.chat.getUserDirectModelConversations.useQuery({});

  const allConversationsRefetch = useCallback(() => {
    KnowledgeBaseConversationsRefetch();
    directModelConversationsRefetch();
  }, [KnowledgeBaseConversationsRefetch, directModelConversationsRefetch]);

  const {
    handleNewConversation,
    handleDeleteConversation,
    handleRenameConversation,
    handleSaveQA,
    handleNewDirectModelConversation,
    handleClearAllDirectModelConversations,
    handleClearAllAgentConversations,
    handleDeleteUserConversationsInKnowledgeBase,
    handleChangeConversationModel,
    handleCreateReport,
    handleNewReportConversation,
    handleGenerateChapterContent,
  } = useConversationActions({
    selectedKnowledgeBase: chatState.selectedKnowledgeBase,
    setKnowledgeBases: chatState.setKnowledgeBases,
    knowledgeBases: chatState.knowledgeBases,
    setSelectedConversationId: chatState.setSelectedConversationId,
    setIsModalVisible: chatState.setIsModalVisible,
    selectedConversationId: chatState.selectedConversationId,
    conversationsMessages: chatState.messages,
    setDirectModelConversations: chatState.setDirectModelConversations,
    allConversationsRefetch,
    modelName: chatState.modelName,
  });

  const handleSendMessage = useCallback(
    (text: string, tem: number, conversationId: string | null) =>
      handleMessage(text, tem, conversationId, {
        chatState,
        recommendKnowledgeBase,
        handleNewDirectModelConversation,
        handleNewReportConversation,
        createConversation,
        renameConversation,
        putQuestion,
        putSpeed,
        putNoAnswer,
        allConversationsRefetch,
        envVariables,
        handleCreateReport,
        scrollToBottom,
      }),
    [chatState, recommendKnowledgeBase,
      handleNewDirectModelConversation, handleNewReportConversation, createConversation,
      renameConversation, putQuestion, putSpeed, putNoAnswer, allConversationsRefetch,
      envVariables, handleCreateReport, scrollToBottom],
  );

  useEffect(() => {
    if (!chatState.selectedConversationId || chatState.queuedMessages.length === 0) {
      return;
    }
    // Don't dequeue while paused — user explicitly stopped
    if (chatState.isPaused) {
      return;
    }

    const isCurrentLoading = chatState.isConversationLoading(chatState.selectedConversationId);

    if (!isCurrentLoading && !chatState.isProcessing) {
      const nextMessage = chatState.queuedMessages[0];
      chatState.setQueuedMessages((prev) => prev.slice(1));
      handleSendMessage(nextMessage.text, 0, chatState.selectedConversationId);
    }
  }, [chatState.isProcessing]);

  const handleClearContext = useCallback((conversationId: string | null) => {
    if (!conversationId) {
      antMessage.warning("请先选择一个会话");
      return;
    }
    const current = chatState.messages.get(conversationId) || [];
    if (current.length === 0) {
      antMessage.info("当前会话暂无上下文可清除");
      return;
    }
    chatState.setContextCutoff(conversationId, current.length);
  }, [chatState.messages, chatState.setContextCutoff]);

  const handlePauseResume = useCallback((conversationId?: string) => {
    const convId = conversationId || chatState.selectedConversationId;
    if (!convId) return;

    const currentPaused = chatState.pausedMap.get(convId) ?? false;
    const newPaused = !currentPaused;

    chatState.setIsPaused(convId, newPaused);

    if (newPaused) {
      // Clear queued messages so they don't auto-fire after abort
      chatState.setQueuedMessages([]);
      const controller = chatState.getAbortController(convId);
      if (controller) {
        controller.abort();
      }
      // Do NOT set isProcessing/isLoading here — let the streaming handler
      // clean those up after it detects the pause and exits gracefully.
    }
  }, [chatState.selectedConversationId, chatState.pausedMap,
    chatState.setIsPaused, chatState.getAbortController,
    chatState.setQueuedMessages]);

  useEffect(() => {
    if (knowledgeBaseStatus === "success" && knowledgeBaseData) {
      const knowledgeBaseList = knowledgeBaseData.data.map((kb) => ({
        id: kb.id,
        name: kb.name,
        description: kb.description,
        coverImage: kb.coverImage ?? "",
        isPublished: kb.isPublished,
        createTime: kb.createTime ?? new Date(),
        knowledgeBaseId: kb.knowledgeBaseId,
        creator: {
          name: kb.creator.name,
          department: kb.creator.department,
        },
        isFavorite: kb.isFavorite ?? false,
        conversations: [],
        conversationCount: kb.conversationCount,
        llmId: kb.llmId,
      }));
      chatState.setKnowledgeBases(knowledgeBaseList);
    } else if (knowledgeBaseStatus === "error") {
      antMessage.error("加载智能体失败");
    }
  }, [knowledgeBaseData, knowledgeBaseStatus]);

  useEffect(() => {
    if (directModelConversationsStatus === "success" && directModelConversationsData) {
      chatState.setDirectModelConversations(directModelConversationsData.data);
    }
  }, [directModelConversationsData, directModelConversationsStatus]);

  useEffect(() => {
    if (KnowledgeBaseConversationsStatus === "success" && KnowledgeBaseConversationsData) {
      chatState.setKnowledgeBases((prev) =>
        prev.map((kb) => {
          const found = KnowledgeBaseConversationsData.data.find((item) => item.knowledgeBaseId === kb.id);
          return found
            ? {
              ...kb,
              conversations: (found.data || []).map((conv) => ({
                id: conv.id,
                name: conv.name,
                apiKey: conv.apiKey,
                dialogID: conv.dialogId,
                isDirectModelConversation: conv.isDirectModelConversation,
                llmId: conv.llmId,
                createTime: conv.createTime ?? new Date(),
                updateTime: conv.updateTime ?? new Date(),
                isFavorite: conv.isFavorite,
                count: conv.count,
              })),
            }
            : kb;
        }),
      );
    } else if (KnowledgeBaseConversationsStatus === "error" && KnowledgeBaseConversationsError) {
      antMessage.error("加载对话失败：" + KnowledgeBaseConversationsError.message);
    }
  }, [KnowledgeBaseConversationsData, knowledgeBaseData,
    KnowledgeBaseConversationsStatus, KnowledgeBaseConversationsError]);

  const { handleRetry, handleCopyCode } = useMessageActions({
    conversationsMessages: chatState.messages,
    selectedConversationId: chatState.selectedConversationId,
    handleSendMessage,
  });

  const togglePanel = useCallback((key: string) => {
    chatState.setExpanded(chatState.expanded === key ? null : key);
  }, [chatState.expanded, chatState.setExpanded]);

  const handleEdit = useCallback((index: number, isEditing: boolean) => {
    if (!chatState.selectedConversationId) {
      console.warn("未选中会话");
      return;
    }
    const currentMessages = getMessages(chatState.selectedConversationId, chatState.messages);
    currentMessages[index].isEditing = isEditing;
    chatState.setMessages((prev) => {
      const updatedMap = new Map(prev);
      updatedMap.set(chatState.selectedConversationId ?? "", currentMessages);
      return updatedMap;
    });
  }, [chatState.selectedConversationId, chatState.messages, chatState.setMessages]);

  const handleSetUploadResult = useCallback((text: string, index: number) => {
    chatState.setUploadResult((prev) => {
      const newUploadResult = [...prev];
      newUploadResult[index] = text;
      return newUploadResult;
    });
  }, [chatState.setUploadResult]);

  const handleDeleteFile = useCallback((index: number) => {
    chatState.setUploadedFiles((prev) => prev.filter((_, i) => i !== index));
    chatState.setUploadResult((prev) => prev.filter((_, i) => i !== index));
  }, [chatState.setUploadedFiles, chatState.setUploadResult]);

  const handleConversationChange = useCallback((id: string | null) => {
    if (chatState.richTemplate) {
      chatState.setInputValue("");
    }
    chatState.setSelectedConversationId(id);
    chatState.setRichTemplate(undefined);
    chatState.setRecommendedKnowledgeBases(null);
    chatState.setFullReportVisible(false);
    chatState.setCanGenerateReport(true);
  }, [chatState.setSelectedConversationId,
    chatState.setRecommendedKnowledgeBases, chatState.setFullReportVisible,
    chatState.setCanGenerateReport, chatState.setInputValue,
    chatState.richTemplate, chatState.setRichTemplate]);

  const handleKnowledgeBaseChange = useCallback((id: number | null) => {
    if (id !== null) {
      if (chatState.knowledgeBases.find((kb) => kb.id === id)?.name === "智慧报告") {
        chatState.setShowReport(true);
        setAvailablePreferredModel(chatState.reportPreferredModel);
      } else {
        chatState.setShowReport(false);
        setAvailablePreferredModel(chatState.agentPreferredModel);
      }
    } else {
      setAvailablePreferredModel(chatState.xiaosuanPreferredModel);
    }
    chatState.setSelectedKnowledgeBase(id);
  }, [chatState.knowledgeBases,
    chatState.setModelName,
    chatState.setShowReport, chatState.setSelectedKnowledgeBase,
    chatState.reportPreferredModel, chatState.agentPreferredModel,
    chatState.xiaosuanPreferredModel,
    envVariables]);

  const handleSendEdited = useCallback((text: string) => {
    handleSendMessage(text, 0.1, chatState.selectedConversationId);
  }, [handleSendMessage, chatState.selectedConversationId]);

  const handleWithReport = useCallback(() => {
    const reportKb = chatState.knowledgeBases.find((kb) => kb.name === "智慧报告");
    if (!reportKb) {
      antMessage.error("未找到智慧报告智能体！");
      return;
    }
    handleKnowledgeBaseChange(reportKb.id);
    chatState.setIsConversationSidebarVisible(true);
    chatState.setShowChatWithAgent(false);
    chatState.setIsSidebarCollapsed(true);
    setHeaderVisible(true);
    chatState.setShowReport(true);
    handleConversationChange(null);
    chatState.setShowChatWithAgent(false);
    chatState.setFullReportVisible(false);
    chatState.setIsKnowledgeSearch(false);
    chatState.setIsLoadingRecommend(false);
  }, [chatState.knowledgeBases, handleKnowledgeBaseChange,
    handleConversationChange, chatState.setIsConversationSidebarVisible,
    chatState.setShowChatWithAgent, chatState.setIsSidebarCollapsed,
    chatState.setShowReport, chatState.setFullReportVisible,
    chatState.setIsKnowledgeSearch, chatState.setIsLoadingRecommend]);

  const handleChatWithAgent = useCallback(() => {
    chatState.setShowChatWithAgent(true);
    chatState.setShowReport(false);
    chatState.setFullReportVisible(false);
  }, [chatState.setShowChatWithAgent, chatState.setShowReport, chatState.setFullReportVisible]);

  const uiProps = useMemo(() => ({
    titleColor,
    fontColor,
    textColor,
    iconColor,
    buttonColor,
    showReport: chatState.showReport,
  }), [chatState.showReport]);

  const stateProps = useMemo(() => ({
    isFaqVisible: chatState.isFaqVisible,
    isKnowledgeSearch: chatState.isKnowledgeSearch,
    isConversationSidebarVisible: chatState.isConversationSidebarVisible,
    isPaused: chatState.isPaused,
    isProcessing: chatState.isProcessing,
    isLoading: chatState.isLoading,
    isLoadingRecommend: chatState.isLoadingRecommend,
    isSidebarCollapsed: chatState.isSidebarCollapsed,
    selectedKnowledgeBase: chatState.selectedKnowledgeBase,
    selectedConversationId: chatState.selectedConversationId,
    recommendedKnowledgeBases: chatState.recommendedKnowledgeBases,
    activeKnowledgeBase: chatState.activeKnowledgeBase,
    recommendedText: chatState.recommendedText,
    inputValue: chatState.inputValue,
    uploadedFiles: chatState.uploadedFiles,
    messages: chatState.messages,
    isSettingDisPlay: false,
    directModelConversations: chatState.directModelConversations,
    modelName: chatState.modelName,
    fullReportContent: chatState.fullReportContent,
    fullReportVisible: chatState.fullReportVisible,
    canGenerateReport: chatState.canGenerateReport,
    loadingMap: chatState.loadingMap,
    processingMap: chatState.processingMap,
    pausedMap: chatState.pausedMap,
    isConversationProcessing: chatState.isConversationProcessing,
    isAnyLoading: chatState.isAnyLoading,
    isAnyProcessing: chatState.isAnyProcessing,
    sidebarWidth: chatState.sidebarWidth,
    // ✅ 使用重命名后的 isHistoryLoading
    isConversationLoading: isHistoryLoading,
    preferredModel: {
      xiaosuan: chatState.xiaosuanPreferredModel,
      agent: chatState.agentPreferredModel,
      report: chatState.reportPreferredModel,
    },
    contextCutoffMap: chatState.contextCutoffMap,
    richTemplate: chatState.richTemplate,
  }), [
    chatState.isFaqVisible,
    chatState.isKnowledgeSearch,
    chatState.isConversationSidebarVisible,
    chatState.isPaused,
    chatState.isProcessing,
    chatState.isLoading,
    chatState.isLoadingRecommend,
    chatState.isSidebarCollapsed,
    chatState.selectedKnowledgeBase,
    chatState.selectedConversationId,
    chatState.recommendedKnowledgeBases,
    chatState.activeKnowledgeBase,
    chatState.recommendedText,
    chatState.inputValue,
    chatState.uploadedFiles,
    chatState.messages,
    chatState.directModelConversations,
    chatState.modelName,
    chatState.fullReportContent,
    chatState.fullReportVisible,
    chatState.canGenerateReport,
    chatState.loadingMap,
    chatState.processingMap,
    chatState.pausedMap,
    chatState.isConversationProcessing,
    chatState.isAnyLoading,
    chatState.isAnyProcessing,
    chatState.sidebarWidth,
    // ✅ 使用重命名后的 isHistoryLoading
    isHistoryLoading,
    chatState.contextCutoffMap,
    chatState.richTemplate,
  ]);

  const callbacksProps = useMemo(() => ({
    handleViewDetails,
    handleSendEdited,
    handleEdit,
    handleCopyCode,
    handleRetry,
    handleSaveQA,
    handleSendMessage,
    handlePauseResume,
    handleNewConversation,
    handleClearContext,
    handleSetUploadResult,
    handleDeleteFile,
    handleChangeConversationModel,
    handleGenerateChapterContent,
    togglePanel,
    setRecommendedKnowledgeBases: chatState.setRecommendedKnowledgeBases,
    setSelectedConversationId: chatState.setSelectedConversationId,
    setSelectedKnowledgeBase: chatState.setSelectedKnowledgeBase,
    setIsKnowledgeSearch: chatState.setIsKnowledgeSearch,
    setInputValue: chatState.setInputValue,
    setHoveredCodeBlock: chatState.setHoveredCodeBlock,
    setUploadedFiles: chatState.setUploadedFiles,
    setMessages: chatState.setMessages,
    setModelName: chatState.setModelName,
    setFullReportContent: chatState.setFullReportContent,
    setFullReportVisible: chatState.setFullReportVisible,
    setCanGenerateReport: chatState.setCanGenerateReport,
    setPreferredModel: {
      xiaosuan: chatState.setXiaosuanPreferredModel,
      agent: chatState.setAgentPreferredModel,
      report: chatState.setReportPreferredModel,
    },
    setRichTemplate: chatState.setRichTemplate,
  }), [
    handleViewDetails,
    handleSendEdited,
    handleEdit,
    handleCopyCode,
    handleRetry,
    handleSaveQA,
    handleSendMessage,
    handlePauseResume,
    handleNewConversation,
    handleClearContext,
    handleSetUploadResult,
    handleDeleteFile,
    handleChangeConversationModel,
    handleGenerateChapterContent,
    togglePanel,
    chatState.setRecommendedKnowledgeBases,
    chatState.setSelectedConversationId,
    chatState.setSelectedKnowledgeBase,
    chatState.setIsKnowledgeSearch,
    chatState.setInputValue,
    chatState.setHoveredCodeBlock,
    chatState.setUploadedFiles,
    chatState.setMessages,
    chatState.setModelName,
    chatState.setFullReportContent,
    chatState.setFullReportVisible,
    chatState.setCanGenerateReport,
    chatState.setRichTemplate,
  ]);

  const handleNewConversationCallback = useCallback((kbId: number) => {
    console.log("chatState", chatState);
    chatState.setSelectedKnowledgeBase(kbId);
    chatState.setSelectedConversationId(null);
    chatState.setFullReportVisible(false);
    if (chatState.selectedKnowledgeBase !== null) {
      if (chatState.knowledgeBases.find((kb) => kb.id === kbId)?.name === "智慧报告") {
        setAvailablePreferredModel(chatState.reportPreferredModel);
      } else {
        setAvailablePreferredModel(chatState.agentPreferredModel);
      }
    } else {
      setAvailablePreferredModel(chatState.xiaosuanPreferredModel);
    }
  }, [chatState.setSelectedKnowledgeBase, chatState.setSelectedConversationId,
    chatState.setFullReportVisible, chatState.setModelName,
    chatState.selectedKnowledgeBase, chatState.reportPreferredModel,
    chatState.agentPreferredModel, chatState.xiaosuanPreferredModel,
    envVariables]);

  return (
    <Layout
      style={{
        marginLeft: isMobile ? 0 : (chatState.isSidebarCollapsed ? 80 : chatState.sidebarWidth),
        height: "calc(100vh - 64px)",
        overflow: "hidden",
        transition: "margin-left 0.2s",
      }}
    >
      <GlobalStyle />
      <div
        style={{
          background: backgroundColor,
          width: "100%",
          height: "100%",
          overflow: "hidden",
        }}
      >
        {isMobile && chatState.isSidebarCollapsed && (
          <Button
            type="text"
            icon={<MenuUnfoldOutlined />}
            onClick={() => chatState.setIsSidebarCollapsed(false)}
            style={{
              position: "fixed",
              top: "68px",
              left: "8px",
              zIndex: 100,
              background: "#fff",
              boxShadow: "0 2px 8px rgba(0,0,0,0.15)",
              borderRadius: "6px",
            }}
          />
        )}
        <Watermark style={{ height: "100%" }} content={""}>
          <KnowledgeBaseSidebar
            onWidthChange={chatState.setSidebarWidth}
            isConversationSidebarVisible={chatState.isConversationSidebarVisible}
            setIsConversationSidebarVisible={chatState.setIsConversationSidebarVisible}
            directModelConversations={chatState.directModelConversations}
            knowledgeBases={chatState.knowledgeBases}
            selectedKnowledgeBase={chatState.selectedKnowledgeBase}
            selectedConversationId={chatState.selectedConversationId}
            isSidebarCollapsed={chatState.isSidebarCollapsed}
            onCollapse={chatState.setIsSidebarCollapsed}
            onKnowledgeBaseChange={handleKnowledgeBaseChange}
            onConversationChange={handleConversationChange}
            onNewConversation={handleNewConversationCallback}
            onDeleteConversation={handleDeleteConversation}
            onRenameConversation={handleRenameConversation}
            onChatWithAgent={handleChatWithAgent}
            setShowChatWithAgent={chatState.setShowChatWithAgent}
            ref={sidebarRef}
            handleClearAllDirectModelConversations={handleClearAllDirectModelConversations}
            handleClearAllAgentConversations={handleClearAllAgentConversations}
            handleDeleteUserConversationsInKnowledgeBase={handleDeleteUserConversationsInKnowledgeBase}
            handleWithReport={handleWithReport}
            setShowReport={chatState.setShowReport}
            setFullReportVisible={chatState.setFullReportVisible}
            setCanGenerateReport={chatState.setCanGenerateReport}
            knowledgeBaseStatus={knowledgeBaseStatus}
            headerVisible={headerVisible}
            setHeaderVisible={setHeaderVisible}
            directModelConversationsRefetch={directModelConversationsRefetch}
            loadingMap={chatState.loadingMap}
            isMobile={isMobile}
          />
          {chatState.showChatWithAgent ? (
            <ChatWithAgentContainer
              onKnowledgeBaseClick={(id) => {
                if (id === chatState.knowledgeBases.find((kb) => kb.name === "智慧报告")?.id) {
                  handleWithReport();
                } else {
                  sidebarRef.current?.handleKnowledgeBaseClick(id);
                }
              }}
            />
          ) : (
            <MainChatArea
              ui={uiProps}
              state={stateProps}
              callbacks={callbacksProps}
              sidebarRef={sidebarRef}
              messagesEndRef={messagesEndRef}
              copyIcons={chatState.copyIcons}
              assName={assName}
              expanded={chatState.expanded}
              username={username}
              knowledgeBases={chatState.knowledgeBases}
              updateMessages={chatState.updateMessages}
              headerVisible={headerVisible}
            />
          )}
        </Watermark>
      </div>
    </Layout>
  );
}

const GlobalStyle = createGlobalStyle`
  .ant-layout-footer {
    display: none;
  }
`;
