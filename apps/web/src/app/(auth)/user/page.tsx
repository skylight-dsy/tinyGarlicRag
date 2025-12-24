"use client";

import { Layout, message as antMessage,
  Watermark }
  from "antd";
import { useEffect, useRef, useState } from "react";
import ChatWithAgentContainer from "src/app/(auth)/user/Components/ChatWithAgentContainer";
import KnowledgeBaseSidebar from "src/app/(auth)/user/Components/KnowledgeBaseSidebar";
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
import { handleMessage } from "./Hooks/handleMessage";
import { useChatState } from "./Hooks/useChatState";
import { useConversationActions } from "./Hooks/useConversationActions";
import { useMessageActions } from "./Hooks/useMessageActions";

export default function UserPage() {

  // 使用自定义 Hook 来管理聊天状态
  const chatState = useChatState();
  const sidebarRef = useRef<{ handleKnowledgeBaseClick: (id: number) => void }>(null);

  // 用来引用消息列表底部的一个空 div
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // 创建一个 useRef 来保存 isPaused 的状态
  const isPausedRef = useRef(false);
  const abortControllerRef = useRef<AbortController | null>(null);
  const { username,envVariables } = useUserStore(); // 获取用户名、角色和清除用户状态的方法
  const { data: conversationMessages } =
  trpc.knowledge.getUserConversation.useQuery(
    { conversationId: chatState.selectedConversationId ?? "" },
    { enabled: !!chatState.selectedConversationId }, // 仅在 conversationId 存在时请求数据
  );

  // sidebar边上区域的顶部的header是否显示
  const [headerVisible, setHeaderVisible] = useState(true);

  // 打开知识库详情卡片
  const handleViewDetails = (id: number) => {
    const kb = chatState.knowledgeBases.find((kb) => kb.id === id);
    if (kb) {
      chatState.setActiveKnowledgeBase(kb);
    }
  };

  // **转换后端数据为 Message 格式**
  useEffect(() => {
    // 未选中对话时展示FAQ
    if (chatState.selectedConversationId) {
      chatState.setIsFaqVisible(false);
    }
    else {
      chatState.setIsFaqVisible(true);
    }
    if (conversationMessages?.data && chatState.selectedConversationId) {
    // 将后端数据转换为 Message 格式
      const formattedMessages: Message[] = conversationMessages.data.flatMap(
        (conv) => [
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
            disliked:conv.disliked ?? undefined,
            docs: conv.docs?.map((doc) => ({
              ...doc,
              kb_name: doc.kb_name ?? undefined, // Convert null to undefined
            })),
            report: conv.report ?? undefined,
          },
        ],
      );

      // 更新特定会话的消息
      chatState.updateMessages(chatState.selectedConversationId, formattedMessages);

      // 如果有消息，则隐藏 FAQ
      if (formattedMessages.length !== 0) {
        chatState.setIsFaqVisible(false);
      }
    }
  }, [conversationMessages, chatState.selectedConversationId]);

  useEffect(() => {
    if (chatState.selectedKnowledgeBase) {
      const kb = chatState.knowledgeBases.find((kb) => kb.id === chatState.selectedKnowledgeBase);
      if (kb && kb.name === "智慧报告") {
        // 3. 打开报告模式
        chatState.setShowReport(true);
        // 把对话选择置为空
        handleConversationChange(null);
        chatState.setShowChatWithAgent(false);
        chatState.setFullReportVisible(false);
        // 把推荐智能体置为false
        chatState.setIsKnowledgeSearch(false);
      }
      chatState.setModelName(chatState.knowledgeBases.find((kb) => kb.id ===
                   chatState.selectedKnowledgeBase)?.llmId ?? envVariables.LLM_V3 ?? "");
      if (chatState.selectedConversationId) {
        chatState.setIsFaqVisible(false);
      } else { chatState.setIsFaqVisible(true); }
    } else {
      if (envVariables.MODEL_V3) {
        chatState.setModelName(envVariables.MODEL_V3); // 如果没有选中知识库，使用默认模型
      }
    }
  }, [chatState.selectedKnowledgeBase]);

  // 滚动到最底部
  const scrollToBottom = () => {
    requestAnimationFrame(() => {
      messagesEndRef.current?.scrollIntoView({
        behavior: "smooth",
      });
    });
  };

  // 当有推荐的智能体时且未选中任何对话时
  useEffect(() => {
    if (chatState.isLoadingRecommend || (chatState.recommendedKnowledgeBases
      && chatState.recommendedKnowledgeBases.length > 0)) {
      if (chatState.isLoadingRecommend) {
        chatState.setIsFaqVisible(false);
      }
    }
  }, [chatState.isLoadingRecommend, chatState.recommendedKnowledgeBases]);

  // 当 isTyping 变为 false 时，将 queuedMessages 中的消息添加到 messages
  useEffect(() => {
    if (!chatState.isLoading && chatState.queuedMessages.length > 0 && chatState.selectedConversationId) {
      const nextMessage = chatState.queuedMessages.shift()!;

      // 将新消息添加到当前会话的消息队列中
      chatState.appendMessage(chatState.selectedConversationId, nextMessage);

      // 更新 queuedMessages
      chatState.setQueuedMessages(chatState.queuedMessages);

      // 自动发送下一条消息
      handleSendMessage(nextMessage.text, 0, chatState.selectedConversationId);
    }
  }, [chatState.isLoading, chatState.queuedMessages, chatState.selectedConversationId]);


  // 存储对话记录
  const putQuestion = trpc.knowledge.saveUserConversation.useMutation();

  // 计算Token生成
  const putSpeed = trpc.chat.createTokenSpeedEntry.useMutation();

  // 重命名对话
  const renameConversation = trpc.chat.renameConversation.useMutation();

  // 储存未回答问题记录
  const putNoAnswer = trpc.chat.createUnansweredQuestion.useMutation();

  // 推荐智能体
  const recommendKnowledgeBase = trpc.user.scheduleKnowledge.useMutation();
  // 新建对话
  const createConversation = trpc.chat.createConversation.useMutation();

  const handleSendMessage = (text: string, tem: number, conversationId: string | null) =>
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
      abortControllerRef,
      isPausedRef,
      envVariables,
      handleCreateReport,
      scrollToBottom,
    });

  const handlePauseResume = () => {
    chatState.setIsPaused((prevIsPaused) => {
      const newIsPaused = !prevIsPaused;
      isPausedRef.current = newIsPaused;

      // 如果在暂停时，将不再处理新数据
      if (newIsPaused && abortControllerRef.current) {
        abortControllerRef.current.abort();
        chatState.setIsProcessing(false);
        chatState.setIsLoading(false);
      }

      return newIsPaused;
    });
  };

  // 加载智能体和对话
  const { data: knowledgeBaseData, status: knowledgeBaseStatus,error: knowledgeBaseError }
   = trpc.chat.getUserAccessibleKnowledgeBases.useQuery(
     undefined, // 无需传递参数
     {
       staleTime: Infinity,
       cacheTime: Infinity,
     },
   );

  useEffect(() => {
    if (knowledgeBaseStatus === "success" && knowledgeBaseData) {
      const knowledgeBaseList = knowledgeBaseData.data.map((kb) => ({
        id: kb.id,
        name: kb.name,
        description: kb.description,
        coverImage: kb.coverImage ?? "",
        isPublished: kb.isPublished, // 是否已发布
        createTime: kb.createTime ?? new Date(), // 创建时间
        knowledgeBaseId: kb.knowledgeBaseId, // 知识库外部 ID
        creator: {
          name: kb.creator.name, // 创建者姓名
          department: kb.creator.department, // 创建者部门
        },
        isFavorite: kb.isFavorite ?? false, // 是否收藏
        conversations: [], // 初始时没有对话
        conversationCount:kb.conversationCount, // 收藏数量
        llmId: kb.llmId,
      }));

      chatState.setKnowledgeBases(knowledgeBaseList);
    } else if (knowledgeBaseStatus === "error") {
      antMessage.error("加载智能体失败");
    }
  }, [knowledgeBaseData]);


  // 获取选定智能体的对话
  const {
    data: KnowledgeBaseConversationsData,
    status: KnowledgeBaseConversationsStatus,
    error: KnowledgeBaseConversationsError,
    refetch: KnowledgeBaseConversationsRefetch,
  } = trpc.chat.getUserConversationsInKnowledgeBase.useQuery(
    { knowledgeBaseId: chatState.knowledgeBases.map((kb) => kb.id) },
  );

  const {
    data: directModelConversationsData,
    status: directModelConversationsStatus,
    refetch: directModelConversationsRefetch,
  } =
  trpc.chat.getUserDirectModelConversations.useQuery(
    {
      onSuccess: (data) => {
        chatState.setDirectModelConversations(data.data); // 更新状态
      },
      onError: (error) => {
        antMessage.error("加载直接与大模型对话失败");
      },
    },
  );

  const allConversationsRefetch = () => {
    KnowledgeBaseConversationsRefetch();
    directModelConversationsRefetch();
  };

  useEffect(() => {
    if (directModelConversationsStatus === "success" && directModelConversationsData) {
      chatState.setDirectModelConversations(directModelConversationsData.data); // 更新状态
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
              })),
            }
            : kb;
        }),
      );
    } else if (KnowledgeBaseConversationsStatus === "error" && KnowledgeBaseConversationsError) {
      antMessage.error("加载对话失败：" + KnowledgeBaseConversationsError.message);
    }
  }, [KnowledgeBaseConversationsData,knowledgeBaseData]);


  const { handleRetry, handleCopyCode } = useMessageActions({
    conversationsMessages:chatState.messages,
    selectedConversationId:chatState.selectedConversationId,
    handleSendMessage,
  });

  const togglePanel = (key: string) => {
    chatState.setExpanded(chatState.expanded === key ? null : key);
  };

  const handleEdit = (index: number, isEditing: boolean) => {
    if (!chatState.selectedConversationId) {
      console.warn("未选中会话");
      return;
    }
    // 获取当前会话的消息
    const currentMessages = getMessages(chatState.selectedConversationId, chatState.messages);
    // 启动目标消息的编辑模式
    currentMessages[index].isEditing = isEditing;
    // 更新本地状态
    chatState.setMessages((prev) => {
      const updatedMap = new Map(prev);
      updatedMap.set(chatState.selectedConversationId ?? "", currentMessages);
      return updatedMap;
    });
  };

  const handleSetUploadResult = (text: string, index: number) => {
    chatState.setUploadResult((prev) => {
      const newUploadResult = [...prev];
      newUploadResult[index] = text;
      return newUploadResult;
    });
  };

  // 删除文件及其内容
  const handleDeleteFile = (index: number) => {
    chatState.setUploadedFiles((prev) => prev.filter((_, i) => i !== index));
    chatState.setUploadResult((prev) => prev.filter((_, i) => i !== index));
  };

  const handleConversationChange = (id) => {
    chatState.setSelectedConversationId(id);
    chatState.setRecommendedKnowledgeBases(null);
    chatState.setFullReportVisible(false);
    chatState.setCanGenerateReport(true);
  };

  const handleKnowledgeBaseChange = (id: number | null) => {
    if (id !== null) {
      chatState.setModelName(chatState.knowledgeBases.find((kb) => kb.id === id)?.llmId ?? envVariables.LLM_V3 ?? "");
      if (chatState.knowledgeBases.find((kb) => kb.id === id)?.name === "智慧报告") {
        chatState.setShowReport(true);
      } else {
        chatState.setShowReport(false);
      }
    } else {
      chatState.setModelName(envVariables.MODEL_V3 ?? "");
    }
    chatState.setSelectedKnowledgeBase(id);
  };

  const handleSendEdited = (text: string) => {
    handleSendMessage(text, 0.1, chatState.selectedConversationId);
  };
  const handleWithReport = () => {
  // 1. 找到“智慧报告”智能体
    const reportKb = chatState.knowledgeBases.find((kb) => kb.name === "智慧报告");
    if (!reportKb) {
      antMessage.error("未找到智慧报告智能体！");
      return;
    }
    // 2. 选中它
    handleKnowledgeBaseChange(reportKb.id);
    chatState.setIsConversationSidebarVisible(true);
    chatState.setShowChatWithAgent(false);
    chatState.setIsSidebarCollapsed(true);
    setHeaderVisible(true);
    // 3. 打开报告模式
    chatState.setShowReport(true);
    // 把对话选择置为空
    handleConversationChange(null);
    chatState.setShowChatWithAgent(false);
    chatState.setFullReportVisible(false);
    // 把推荐智能体置为false
    chatState.setIsKnowledgeSearch(false);
    chatState.setIsLoadingRecommend(false);
  };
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
    selectedKnowledgeBase:chatState.selectedKnowledgeBase,
    setKnowledgeBases:chatState.setKnowledgeBases,
    knowledgeBases: chatState.knowledgeBases,
    setSelectedConversationId:chatState.setSelectedConversationId,
    setIsModalVisible:chatState.setIsModalVisible,
    selectedConversationId:chatState.selectedConversationId,
    conversationsMessages:chatState.messages,
    setDirectModelConversations:chatState.setDirectModelConversations,
    allConversationsRefetch,
    modelName: chatState.modelName,
  });
  const handleChatWithAgent = () => {
    chatState.setShowChatWithAgent(true);
    chatState.setShowReport(false);
    chatState.setFullReportVisible(false);
  };

  return (
    <Layout style={{ marginLeft: chatState.isSidebarCollapsed ? "80px" : "250px",height:"calc(100vh - 64px)" }}>
      <GlobalStyle />
      <div style={{ background: backgroundColor, width:"100%" }}>
        <Watermark style={{ height: "100%" }} content={""}>
          <KnowledgeBaseSidebar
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
            onNewConversation={(kbId) => {
              chatState.setSelectedKnowledgeBase(kbId);
              chatState.setSelectedConversationId(null);
              chatState.setFullReportVisible(false);
              if (chatState.selectedKnowledgeBase !== null) {
                chatState.setModelName(chatState.knowledgeBases.find((kb) => kb.id ===
                   chatState.selectedKnowledgeBase)?.llmId ?? envVariables.LLM_V3 ?? "");
              } else {
                chatState.setModelName(envVariables.MODEL_V3 ?? "");
              }
            }}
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
          />
          { chatState.showChatWithAgent ? (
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
              ui={{ titleColor, fontColor, textColor, iconColor, buttonColor, showReport: chatState.showReport }}
              state={{
                isFaqVisible: chatState.isFaqVisible,
                isKnowledgeSearch: chatState.isKnowledgeSearch,
                isConversationSidebarVisible: chatState.isConversationSidebarVisible,
                isPaused: chatState.isPaused,
                isProcessing:chatState.isProcessing,
                isLoading:chatState.isLoading,
                isLoadingRecommend:chatState.isLoadingRecommend,
                isSidebarCollapsed:chatState.isSidebarCollapsed,
                selectedKnowledgeBase:chatState.selectedKnowledgeBase,
                selectedConversationId:chatState.selectedConversationId,
                recommendedKnowledgeBases:chatState.recommendedKnowledgeBases,
                activeKnowledgeBase:chatState.activeKnowledgeBase,
                recommendedText:chatState.recommendedText,
                inputValue:chatState.inputValue,
                uploadedFiles:chatState.uploadedFiles,
                messages:chatState.messages,
                isSettingDisPlay:false,
                directModelConversations:chatState.directModelConversations,
                modelName:chatState.modelName,
                fullReportContent:chatState.fullReportContent,
                fullReportVisible:chatState.fullReportVisible,
                canGenerateReport:chatState.canGenerateReport,
              }}
              callbacks={{
                handleViewDetails,
                handleSendEdited,
                handleEdit,
                handleCopyCode,
                handleRetry,
                handleSaveQA,
                handleSendMessage,
                handlePauseResume,
                handleNewConversation,
                handleSetUploadResult,
                handleDeleteFile,
                handleChangeConversationModel,
                handleGenerateChapterContent,
                togglePanel,
                setRecommendedKnowledgeBases:chatState.setRecommendedKnowledgeBases,
                setSelectedConversationId:chatState.setSelectedConversationId,
                setSelectedKnowledgeBase:chatState.setSelectedKnowledgeBase,
                setIsKnowledgeSearch:chatState.setIsKnowledgeSearch,
                setInputValue:chatState.setInputValue,
                setHoveredCodeBlock:chatState.setHoveredCodeBlock,
                setUploadedFiles:chatState.setUploadedFiles,
                setMessages:chatState.setMessages,
                setModelName:chatState.setModelName,
                setFullReportContent:chatState.setFullReportContent,
                setFullReportVisible:chatState.setFullReportVisible,
                setCanGenerateReport:chatState.setCanGenerateReport,
              }}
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
