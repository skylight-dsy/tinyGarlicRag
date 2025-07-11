"use client";

import { Layout, message as antMessage,
  Watermark }
  from "antd";
import { useEffect, useRef } from "react";
import ChatWithAgentContainer from "src/app/(auth)/user/Components/ChatWithAgentContainer";
import KnowledgeBaseSidebar from "src/app/(auth)/user/Components/KnowledgeBaseSidebar";
import { History,Message } from "src/models/message";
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
import { getConversationById, getMessages } from "src/utils/chat/findChat";
import { createGlobalStyle } from "styled-components";

import MainChatArea from "./Components/MainChatArea";
import { handleSendMessageByType } from "./Hooks/handleSendMessageByType";
import { isDirectModelConversation } from "./Hooks/isDirectModelConversations";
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
      chatState.setModelName(chatState.knowledgeBases.find((kb) => kb.id ===
                   chatState.selectedKnowledgeBase)?.llmId ?? envVariables.LLM_V3);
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
      window.scrollTo({
        top: document.body.scrollHeight,
        behavior: "smooth",
      });
    });
  };

  // 在每次消息列表更新时滚动到底部
  useEffect(() => {
    scrollToBottom();
  }, [chatState.messages]);

  // 当有推荐的智能体时且未选中任何对话时
  useEffect(() => {
    if (chatState.isLoadingRecommend || (chatState.recommendedKnowledgeBases
      && chatState.recommendedKnowledgeBases.length > 0)) {
      chatState.setIsFaqVisible(false);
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
  const handleSendMessage = async (text: string, tem: number, conversationId: string | null) => {

    if (chatState.uploadedFiles.some((f) => f.status !== "done")) {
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
        knowledgeIds: chatState.knowledgeBases.map((kb) => kb.id.toString()),
      });
      chatState.setIsLoadingRecommend(false); // 推荐完成后设置加载状态为 false
      // 如果推荐结果有值，则渲染推荐的知识库并终止后续操作
      if (result.relatedKbs) {
        chatState.setRecommendedKnowledgeBases(result.relatedKbs);
        return; // 终止后续会话操作
      }
    } else {
      chatState.setRecommendedKnowledgeBases(null);
    }
    let apiKey: string | undefined = undefined;

    // 如果没有选中会话 ID，自动创建新会话
    if (conversationId === null) {
      try {
        let result;
        if (chatState.selectedKnowledgeBase === null) {
        // 没有选中知识库时，直接与大模型对话
          result = await handleNewDirectModelConversation(text);
        } else {
        // 如果选中了知识库，则创建一个新对话
          result = await createConversation.mutateAsync({
            conversationName: "新的对话",
            knowledgeBaseId: chatState.selectedKnowledgeBase,
            llm_id: chatState.modelName,
          });
        }

        conversationId = result.conversationId; // 使用新创建的会话 ID
        chatState.setSelectedConversationId(conversationId); // 设置当前选中的会话
        apiKey = result.apiKey; // 获取会话的 API Key

        // 更新知识库的对话列表
        if (chatState.selectedKnowledgeBase !== null) {
          chatState.setKnowledgeBases((prevKnowledgeBases) =>
            prevKnowledgeBases.map((kb) =>
              kb.id === chatState.selectedKnowledgeBase
                ? {
                  ...kb,
                  conversations: [
                    {
                      id: result.conversationId,
                      name: "新的对话",
                      apiKey: result.apiKey,
                      dialogID: result.dialogId,
                      isDirectModelConversation: result.isDirectModelConversation,
                      llmId: result.llmId,
                      createTime:result.createTime,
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
      .filter((msg) => msg.sender !== "loading")
      .map((msg) => ({ role: msg.sender === "user" ? "user" : "assistant", content: msg.text }));

    await handleSendMessageByType({
      text,
      isDirectModelConversation:isDirectModel,
      isProcessing:chatState.isProcessing,
      setIsLoading:chatState.setIsLoading,
      setIsProcessing:chatState.setIsProcessing,
      setInputValue:chatState.setInputValue,
      isPausedRef,
      updateMessagesCallback: (updateCallback) => {
        // 更新特定对话的消息列表
        chatState.setMessages((prevConversations) => {
          const updatedMessages = updateCallback(currentMessages);
          return new Map(prevConversations.set(conversationId || "", updatedMessages));
        });
      },
      currentMessages,
      setIsFaqVisible:chatState.setIsFaqVisible,
      abortControllerRef,
      scrollToBottom,
      setIsPaused:chatState.setIsPaused,
      knowledgeBases:chatState.knowledgeBases,
      selectedKnowledgeBase:chatState.selectedKnowledgeBase,
      putQuestion,
      putSpeed,
      putNoAnswer,
      conversationId:conversationId ?? "",
      apiKey: apiKey ?? " ",
      history,
      model: chatState.modelName, // 模型名称
      setKnowledgeBases:chatState.setKnowledgeBases,
      renameConversation,
      setDirectModelConversations:chatState.setDirectModelConversations,
      setUploadedFiles:chatState.setUploadedFiles,
      uploadedFiles: chatState.uploadedFiles,
      uploadResult:chatState.uploadResult,
    });
    // 重新获取对话数据
    allConversationsRefetch();
  };

  console.log(chatState.modelName);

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
  const { data: knowledgeBaseData, status: knowledgeBaseStatus } = trpc.chat.getUserAccessibleKnowledgeBases.useQuery(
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
    data: allConversationsData,
    status: allConversationsStatus,
    error: allConversationsError,
    refetch: allConversationsRefetch,
  } = trpc.chat.getUserConversationsInKnowledgeBase.useQuery(
    { knowledgeBaseId: chatState.knowledgeBases.map((kb) => kb.id) },
  );

  const { data: directModelConversationsData, status: directModelConversationsStatus } =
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

  useEffect(() => {
    if (directModelConversationsStatus === "success" && directModelConversationsData) {
      chatState.setDirectModelConversations(directModelConversationsData.data); // 更新状态
    }
  }, [directModelConversationsData, directModelConversationsStatus]);


  useEffect(() => {
    if (allConversationsStatus === "success" && allConversationsData) {
      chatState.setKnowledgeBases((prev) =>
        prev.map((kb) => {
          const found = allConversationsData.data.find((item) => item.knowledgeBaseId === kb.id);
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
              })),
            }
            : kb;
        }),
      );
    } else if (allConversationsStatus === "error" && allConversationsError) {
      antMessage.error("加载对话失败：" + allConversationsError.message);
    }
  }, [allConversationsData,knowledgeBaseData]);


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

  const handleSendEdited = (text: string) => {
    handleSendMessage(text, 0.1, chatState.selectedConversationId);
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
            onKnowledgeBaseChange={(id) => chatState.setSelectedKnowledgeBase(id)}
            onConversationChange={(id) => {
              chatState.setSelectedConversationId(id);
              chatState.setRecommendedKnowledgeBases(null);
              if (id == null) {
                if (chatState.selectedKnowledgeBase !== null) {
                  chatState.setModelName(chatState.knowledgeBases.find((kb) => kb.id ===
                   chatState.selectedKnowledgeBase)?.llmId ?? envVariables.LLM_V3);
                } else {
                  chatState.setModelName(envVariables.MODEL_V3);
                }
              } else {
                const conversation = getConversationById(
                  id,
                  chatState.knowledgeBases,
                  chatState.directModelConversations,
                );
                if (conversation) {
                  chatState.setModelName(conversation.llmId ?? envVariables.MODEL_V3);
                } else {
                  chatState.setModelName(envVariables.MODEL_V3);
                }
              }
            }}
            onNewConversation={(kbId) => {
              chatState.setSelectedKnowledgeBase(kbId);
              chatState.setSelectedConversationId(null);
              if (chatState.selectedKnowledgeBase !== null) {
                chatState.setModelName(chatState.knowledgeBases.find((kb) => kb.id ===
                   chatState.selectedKnowledgeBase)?.llmId ?? envVariables.LLM_V3);
              } else {
                chatState.setModelName(envVariables.MODEL_V3);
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
          />

          { chatState.showChatWithAgent ? (
            <ChatWithAgentContainer
              onKnowledgeBaseClick={(id) => {
                sidebarRef.current?.handleKnowledgeBaseClick(id);
              }}
            />
          ) : (
            <MainChatArea
              ui={{ titleColor, fontColor, textColor, iconColor, buttonColor }}
              state={{
                isFaqVisible:chatState.isFaqVisible,
                isKnowledgeSearch:chatState.isKnowledgeSearch,
                isConversationSidebarVisible:chatState.isConversationSidebarVisible,
                isPaused:chatState.isPaused,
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
              }}
              sidebarRef={sidebarRef}
              messagesEndRef={messagesEndRef}
              copyIcons={chatState.copyIcons}
              assName={assName}
              expanded={chatState.expanded}
              username={username}
              knowledgeBases={chatState.knowledgeBases}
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
