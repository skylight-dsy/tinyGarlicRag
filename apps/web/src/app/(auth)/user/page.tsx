"use client";

import { Layout, message as antMessage,
  Watermark }
  from "antd";
import { Suspense,useEffect, useRef, useState } from "react";
import ChatWithAgentContainer from "src/app/(auth)/user/Components/ChatWithAgentContainer";
import KnowledgeBaseSidebar from "src/app/(auth)/user/Components/KnowledgeBaseSidebar";
import MessageListContainer from "src/app/(auth)/user/Components/MessageListContainer";
import FaqSection from "src/app/(auth)/user/Components/QuestionSection";
import TextAreaWithButton from "src/app/(auth)/user/Components/TextAreaWithButton";
import { History,Message } from "src/models/message";
import { trpc } from "src/server/trpc/api";
import { SanitizedKnowledgeBase } from "src/server/trpc/route/user/getRecommendKnowledge";
import { useUserStore } from "src/store/userStore";
import { Conversation,KnowledgeBase } from "src/types/knowledgeBase";
import { categories } from "src/utils/chat/categories";
import {
  assName,
  backgroundColor,
  buttonColor,
  fontColor,
  iconColor,
  textColor,
  titleColor,
} from "src/utils/chat/chatStyle";
import { handleDislike,handleLike } from "src/utils/chat/feedBackHandler";
import { getMessages } from "src/utils/chat/findChat";
import styled, { createGlobalStyle } from "styled-components";

import KnowledgeBaseList from "./Components/KnowledgeRecommendList";
import { handleSendMessageByType } from "./Hooks/handleSendMessageByType";
import { isDirectModelConversation } from "./Hooks/isDirectModelConversations";
import { useConversationActions } from "./Hooks/useConversationActions";
import { useMessageActions } from "./Hooks/useMessageActions";

function Page() {
  const sidebarRef = useRef<{ handleKnowledgeBaseClick: (id: number) => void }>(null);

  const [inputValue, setInputValue] = useState("");
  // 控制消息暂停/继续
  const [isPaused, setIsPaused] = useState(false);

  const [messages, setMessages] = useState<Map<string, Message[]>>(new Map());

  // 用于存储等待显示的消息
  const [queuedMessages, setQueuedMessages] = useState<Message[]>([]);
  // 控制常见问题部分的显示/隐藏
  const [isFaqVisible, setIsFaqVisible] = useState(true);
  // 控制悬停状态
  const [hoveredCodeBlock, setHoveredCodeBlock] = useState<number | null>(null);

  const [expanded, setExpanded] = useState<string | null>(null); // 记录展开的Panel

  // 记录选择的智能体
  const [selectedKnowledgeBase, setSelectedKnowledgeBase] = useState<number | null>(null);
  // 记录和大模型直接对话的列表
  const [directModelConversations, setDirectModelConversations] = useState<Conversation[]>([]);
  // 记录所有知识库有关的对话列表
  const [knowledgeBases, setKnowledgeBases] = useState<KnowledgeBase[]>([]);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [isModalVisible, setIsModalVisible] = useState(false);
  const [selectedConversationId, setSelectedConversationId] = useState<string | null>(null);
  const [loadedKnowledgeBases, setLoadedKnowledgeBases] = useState<number[]>([]);
  const [hasFetchedKnowledgeBases, setHasFetchedKnowledgeBases] = useState(false);
  // 推荐的知识库
  const [recommendedKnowledgeBases, setRecommendedKnowledgeBases] = useState<SanitizedKnowledgeBase[] | null>(null);
  // 推荐加载状态
  const [isLoadingRecommend, setIsLoadingRecommend] = useState(false);
  // 用来引用消息列表底部的一个空 div
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // 是否响应？
  const [isLoading, setIsLoading] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false); // 新增状态，表示是否正在处理消息

  // 新增：维护一个状态对象来记录每条消息的复制按钮状态
  const [copyIcons, setCopyIcons] = useState<Record<number, React.ReactNode>>({});

  // 是否显示和智能体对话
  const [showChatWithAgent, setShowChatWithAgent] = useState(false);
  // 上传文件之后的返回值
  const [uploadResult, setUploadResult] = useState<string>("");
  // 创建一个 useRef 来保存 isPaused 的状态
  const isPausedRef = useRef(false);
  // 记录聊天上传的文件
  const [uploadedFiles, setUploadedFiles] = useState<any[]>([]);
  const abortControllerRef = useRef<AbortController | null>(null);
  const [recommendedText, setRecommendedText] = useState<string | null>(null);
  const { username } = useUserStore(); // 获取用户名、角色和清除用户状态的方法
  const [isConversationSidebarVisible, setIsConversationSidebarVisible] = useState(false);
  const [isKnowledgeSearch, setIsKnowledgeSearch] = useState(false);
  const { data: conversationMessages } =
  trpc.knowledge.getUserConversation.useQuery(
    { conversationId: selectedConversationId ?? "" },
    { enabled: !!selectedConversationId }, // 仅在 conversationId 存在时请求数据
  );
  const [activeKnowledgeBase, setActiveKnowledgeBase] = useState<KnowledgeBase | null>(null);
  // 更新特定会话的消息
  const updateMessages = (conversationId: string, newMessages: Message[]) => {
    setMessages((prev) => {
      const updatedMessages = new Map(prev);
      updatedMessages.set(conversationId, newMessages);
      return updatedMessages;
    });
  };

  // 向特定会话追加消息
  const appendMessage = (conversationId: string, newMessage: Message) => {
    setMessages((prev) => {
      const updatedMessages = new Map(prev);
      const existingMessages = updatedMessages.get(conversationId) || [];
      updatedMessages.set(conversationId, [...existingMessages, newMessage]);
      return updatedMessages;
    });
  };

  // 打开知识库详情卡片
  const handleViewDetails = (id: number) => {
    const kb = knowledgeBases.find((kb) => kb.id === id);
    if (kb) {
      setActiveKnowledgeBase(kb);
    }
  };

  // **转换后端数据为 Message 格式**
  useEffect(() => {
    // 未选中对话时展示FAQ
    if (selectedConversationId) {
      setIsFaqVisible(false);
    }
    else {
      setIsFaqVisible(true);
    }
    if (conversationMessages?.data && selectedConversationId) {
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
      updateMessages(selectedConversationId, formattedMessages);

      // 如果有消息，则隐藏 FAQ
      if (formattedMessages.length !== 0) {
        setIsFaqVisible(false);
      }
    }
  }, [conversationMessages, selectedConversationId]);

  useEffect(() => {
    if (selectedKnowledgeBase) {
      if (selectedConversationId) {
        setIsFaqVisible(false);
      } else { setIsFaqVisible(true); }
    }
  }, [selectedKnowledgeBase]);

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
  }, [messages]);

  // 当有推荐的智能体时且未选中任何对话时
  useEffect(() => {
    if (isLoadingRecommend || (recommendedKnowledgeBases && recommendedKnowledgeBases.length > 0)) {
      setIsFaqVisible(false);
    }
  }, [isLoadingRecommend, recommendedKnowledgeBases]);

  // 当 isTyping 变为 false 时，将 queuedMessages 中的消息添加到 messages
  useEffect(() => {
    if (!isLoading && queuedMessages.length > 0 && selectedConversationId) {
      const nextMessage = queuedMessages.shift()!;

      // 将新消息添加到当前会话的消息队列中
      appendMessage(selectedConversationId, nextMessage);

      // 更新 queuedMessages
      setQueuedMessages(queuedMessages);

      // 自动发送下一条消息
      handleSendMessage(nextMessage.text, 0, selectedConversationId);
    }
  }, [isLoading, queuedMessages, selectedConversationId]);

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

    if (uploadedFiles.some((f) => f.status !== "done")) {
      antMessage.warning("请等待文件解析完成");
      return;
    }

    if (!text.trim()) {
      antMessage.warning("不能发送空消息哦");
      return;
    }

    if (isKnowledgeSearch) {
      setInputValue("");
      setIsLoadingRecommend(true); // 开始推荐时设置加载状态为 true
      setRecommendedText(text); // 设置推荐文本
      const result = await recommendKnowledgeBase.mutateAsync({
        query: text,
        knowledgeIds: knowledgeBases.map((kb) => kb.id.toString()),
      });
      setIsLoadingRecommend(false); // 推荐完成后设置加载状态为 false
      // 如果推荐结果有值，则渲染推荐的知识库并终止后续操作
      if (result.relatedKbs) {
        setRecommendedKnowledgeBases(result.relatedKbs);
        return; // 终止后续会话操作
      }
    } else {
      setRecommendedKnowledgeBases(null);
    }
    let apiKey: string | undefined = undefined;

    // 如果没有选中会话 ID，自动创建新会话
    if (conversationId === null) {
      try {
        let result;
        if (selectedKnowledgeBase === null) {
        // 没有选中知识库时，直接与大模型对话
          result = await handleNewDirectModelConversation(text);
        } else {
        // 如果选中了知识库，则创建一个新对话
          result = await createConversation.mutateAsync({
            conversationName: "新的对话",
            knowledgeBaseId: selectedKnowledgeBase,
          });
        }

        conversationId = result.conversationId; // 使用新创建的会话 ID
        setSelectedConversationId(conversationId); // 设置当前选中的会话
        apiKey = result.apiKey; // 获取会话的 API Key

        // 更新知识库的对话列表
        if (selectedKnowledgeBase !== null) {
          setKnowledgeBases((prevKnowledgeBases) =>
            prevKnowledgeBases.map((kb) =>
              kb.id === selectedKnowledgeBase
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

    const currentMessages = messages.get(conversationId || "") || [];
    // 检查是否为直接与大模型对话
    const isDirectModel = isDirectModelConversation(
      selectedConversationId,
      directModelConversations,
      knowledgeBases,
      selectedKnowledgeBase,
    );
    const history: History[] = currentMessages
      .filter((msg) => msg.sender !== "loading")
      .map((msg) => ({ role: msg.sender === "user" ? "user" : "assistant", content: msg.text }));
    await handleSendMessageByType({
      text,
      isDirectModelConversation:isDirectModel,
      isProcessing,
      setIsLoading,
      setIsProcessing,
      setInputValue,
      isPausedRef,
      updateMessagesCallback: (updateCallback) => {
        // 更新特定对话的消息列表
        setMessages((prevConversations) => {
          const updatedMessages = updateCallback(currentMessages);
          return new Map(prevConversations.set(conversationId || "", updatedMessages));
        });
      },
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
      conversationId:conversationId ?? "",
      apiKey: apiKey ?? " ",
      history,
      model: "deepseek-r1", // 模型名称
      setKnowledgeBases,
      renameConversation,
      setDirectModelConversations,
      setUploadedFiles,
      uploadedFiles,
      uploadResult,
    });
  };


  const handlePauseResume = () => {
    setIsPaused((prevIsPaused) => {
      const newIsPaused = !prevIsPaused;
      isPausedRef.current = newIsPaused;

      // 如果在暂停时，将不再处理新数据
      if (newIsPaused && abortControllerRef.current) {
        abortControllerRef.current.abort();
        setIsProcessing(false);
        setIsLoading(false);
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
      }));

      setKnowledgeBases(knowledgeBaseList);
      setHasFetchedKnowledgeBases(true); // 确保不会再次触发
    } else if (knowledgeBaseStatus === "error") {
      antMessage.error("加载智能体失败");
    }
  }, [knowledgeBaseData]);


  // 获取选定智能体的对话
  const {
    data: allConversationsData,
    status: allConversationsStatus,
    error: allConversationsError,
  } = trpc.chat.getUserConversationsInKnowledgeBase.useQuery(
    { knowledgeBaseId: knowledgeBases.map((kb) => kb.id) },
  );

  const { data: directModelConversationsData, status: directModelConversationsStatus } =
  trpc.chat.getUserDirectModelConversations.useQuery(
    {
      onSuccess: (data) => {
        setDirectModelConversations(data.data); // 更新状态
      },
      onError: (error) => {
        antMessage.error("加载直接与大模型对话失败");
      },
    },
  );

  useEffect(() => {
    if (directModelConversationsStatus === "success" && directModelConversationsData) {
      setDirectModelConversations(directModelConversationsData.data); // 更新状态
    }
  }, [directModelConversationsData, directModelConversationsStatus]);


  useEffect(() => {
    if (allConversationsStatus === "success" && allConversationsData) {
      setKnowledgeBases((prev) =>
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


  const handleLinkClick = (e: React.MouseEvent<HTMLAnchorElement>) => {

    // 等待中直接返回
    if (isLoading || isProcessing) {
      e.preventDefault();
      return;
    }

    // 阻止默认事件
    e.preventDefault();

    // 参数
    const text = (e.target as HTMLAnchorElement).innerText;

    // 发消息
    handleSendMessage(text, 0,selectedConversationId);

    // 滚动到页面底部
    scrollToBottom();
  };
  const sendFeedback = trpc.chat.sendFeedback.useMutation();
  const updateUserConversation =
  trpc.knowledge.updateUserConversation.useMutation();

  const handleFeedback = async (query: string, answer: string, feedback: number) => {
    try {
      sendFeedback.mutate({ query, answer, feedback, username: username ?? ""
        ,knowledgeBaseID:selectedKnowledgeBase ?? 0 });
      antMessage.success("反馈成功");
    } catch (error: any) {
      antMessage.error("反馈失败:" + error.message);
    }
  };

  // 更新消息反馈状态
  const updateMessageFeedback = async (
    text: string,
    feedbackGiven: boolean,
    disliked?: number,
  ) => {
    if (!selectedConversationId) {
      console.warn("未选中会话，无法更新反馈状态");
      return;
    }

    // 获取当前会话的消息
    const currentMessages = getMessages(selectedConversationId, messages);

    // 找到目标消息
    const targetMessage = currentMessages.find((msg) => msg.text === text);

    // 如果未找到目标消息，直接返回
    if (!targetMessage) {
      antMessage.warning("未找到目标消息，无法更新反馈状态");
      return;
    }

    // 提交更新到后端
    await updateUserConversation.mutateAsync({
      id: targetMessage.id ?? 0,
      disliked: feedbackGiven ? disliked : undefined,
    });

    // 更新本地状态
    const updatedMessages = currentMessages.map((msg) =>
      msg.text === text ? { ...msg, feedbackGiven, disliked } : msg,
    );

    // 更新 Map 中的消息
    setMessages((prev) => {
      const updatedMap = new Map(prev);
      updatedMap.set(
        selectedConversationId,
        updatedMessages.map((msg) => ({
          ...msg,
          disliked:  msg.disliked ,
        })),
      );
      return updatedMap;
    });
  };

  const putDislikeQuestion = trpc.knowledge.putDislikeQuestion.useMutation();
  const deleteDislikeQuestion = trpc.knowledge.deleteDislikeQuestion.useMutation();

  const { handleRetry, handleCopyCode } = useMessageActions({
    conversationsMessages:messages,
    selectedConversationId,
    handleSendMessage,
  });

  const togglePanel = (key: string) => {
    setExpanded(expanded === key ? null : key);
  };

  const handleEdit = (index: number, isEditing: boolean) => {
    if (!selectedConversationId) {
      console.warn("未选中会话");
      return;
    }
    // 获取当前会话的消息
    const currentMessages = getMessages(selectedConversationId, messages);
    // 启动目标消息的编辑模式
    currentMessages[index].isEditing = isEditing;
    // 更新本地状态
    setMessages((prev) => {
      const updatedMap = new Map(prev);
      updatedMap.set(selectedConversationId, currentMessages);
      return updatedMap;
    });
  };

  const handleSendEdited = (text: string) => {
    handleSendMessage(text, 0.1, selectedConversationId);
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
  } = useConversationActions({
    selectedKnowledgeBase,
    setKnowledgeBases,
    knowledgeBases,
    setSelectedConversationId,
    setIsModalVisible,
    selectedConversationId,
    conversationsMessages:messages,
    setDirectModelConversations,
  });
  const handleChatWithAgent = () => {
    setShowChatWithAgent(true);
  };

  return (
    <Layout style={{ marginLeft: isSidebarCollapsed ? "80px" : "250px",height:"calc(100vh - 64px)" }}>
      <GlobalStyle />
      <div style={{ background: backgroundColor, width:"100%" }}>
        <Watermark style={{ height: showChatWithAgent ? "100%" : "82%", overflow: "auto" }} content={""}>
          <KnowledgeBaseSidebar
            isConversationSidebarVisible={isConversationSidebarVisible}
            setIsConversationSidebarVisible={setIsConversationSidebarVisible}
            directModelConversations={directModelConversations}
            knowledgeBases={knowledgeBases}
            selectedKnowledgeBase={selectedKnowledgeBase}
            selectedConversationId={selectedConversationId}
            isSidebarCollapsed={isSidebarCollapsed}
            onCollapse={setIsSidebarCollapsed}
            onKnowledgeBaseChange={(id) => setSelectedKnowledgeBase(id)}
            onConversationChange={(id) => { setSelectedConversationId(id); setRecommendedKnowledgeBases(null); }}
            onNewConversation={(kbId) => {
              setSelectedKnowledgeBase(kbId);
              setSelectedConversationId(null);
            }}
            onDeleteConversation={handleDeleteConversation}
            onRenameConversation={handleRenameConversation}
            onChatWithAgent={handleChatWithAgent}
            setShowChatWithAgent={setShowChatWithAgent}
            ref={sidebarRef}
            handleClearAllDirectModelConversations={handleClearAllDirectModelConversations}
            handleClearAllAgentConversations={handleClearAllAgentConversations}
            handleDeleteUserConversationsInKnowledgeBase={handleDeleteUserConversationsInKnowledgeBase}
          />

          {showChatWithAgent ? (
            <ChatWithAgentContainer
              onKnowledgeBaseClick={(id) => {
                sidebarRef.current?.handleKnowledgeBaseClick(id);
              }}
            />
          ) : (
            <ChatContainer>
              {isFaqVisible && (
                <div style={{ position: "absolute",
                  top: isConversationSidebarVisible ? "60%" : "50%",
                  left:  isConversationSidebarVisible ?
                    "calc(50% + 125px)" : "50%", transform: "translate(-50%,-100%)" }}
                >
                  <FaqSection
                    categories={categories}
                    handleLinkClick={handleLinkClick}
                    titleColor={titleColor}
                    fontColor={fontColor}
                    selectedKnowledgeBase={selectedKnowledgeBase}
                  />
                </div>
              )}
              <div style={{ marginTop:isConversationSidebarVisible ? "calc(11.14rem - 64px)" : "0px",
                marginLeft:isConversationSidebarVisible ? "250px" : "0px",
              }}
              >
                {recommendedKnowledgeBases || isLoadingRecommend ? ( // 当有推荐知识库或正在加载时渲染推荐组件
                  <KnowledgeBaseList
                    data={recommendedKnowledgeBases || []}
                    isLoading={isLoadingRecommend}
                    onViewDetails={handleViewDetails}
                    activeKnowledgeBase={activeKnowledgeBase}
                    handleKnowledgeBaseClick={(id: number) => {
                      sidebarRef.current?.handleKnowledgeBaseClick(id);
                      setRecommendedKnowledgeBases(null);
                      setSelectedConversationId(null); // 清除选中的对话
                    }}
                    onConversationChange={(id: number) => {
                      setSelectedKnowledgeBase(id);
                      setRecommendedKnowledgeBases(null);
                    }}
                    setIsKnowledgeSearch={((isSearch: boolean) => setIsKnowledgeSearch(isSearch))}
                    recommendedText={recommendedText}
                  />
                ) : (
                  <MessageListContainer
                    handleSendEdited={handleSendEdited}
                    handleEdit={handleEdit}
                    isSending={!isPaused && isProcessing}
                    messagesEndRef={messagesEndRef}
                    messages={getMessages(selectedConversationId, messages)}
                    textColor={textColor}
                    iconColor={iconColor}
                    copyIcons={copyIcons}
                    handleCopyCode={handleCopyCode}
                    handleLike={(message, index) =>
                      handleLike(
                        message,
                        handleFeedback,
                        index,
                        getMessages(selectedConversationId, messages),
                        updateMessageFeedback,
                        selectedKnowledgeBase ?? 0,
                      )
                    }
                    handleDislike={(message, index) =>
                      handleDislike(message, index, messages.get(selectedConversationId || "")
                 || [], updateMessageFeedback,
                      putDislikeQuestion, deleteDislikeQuestion,
                      selectedKnowledgeBase ?? 0)
                    }
                    setHoveredCodeBlock={setHoveredCodeBlock}
                    assName={assName}
                    handleRetry={ handleRetry }
                    togglePanel={togglePanel}
                    expanded={expanded}
                    userName={username}
                    handleAddAnswer={handleSaveQA}
                  />
                )}
              </div>
              <StickyInputContainer
                isSidebarCollapsed={isSidebarCollapsed}
                isFaqVisible={isFaqVisible}
                isConversationSidebarVisible={isConversationSidebarVisible}
              >
                <TextAreaWithButton
                  hasKnowledgeBase={knowledgeBases.length > 0}
                  isKnowledgeSearch={isKnowledgeSearch}
                  setIsKnowledgeSearch={setIsKnowledgeSearch}
                  value={inputValue}
                  onChange={(e) => setInputValue(e.target.value)}
                  onPressEnter={() => handleSendMessage(inputValue,0,selectedConversationId)}
                  onButtonClick={() => handleSendMessage(inputValue,0,selectedConversationId)}
                  onPause={handlePauseResume}
                  isLoading={isLoading}
                  isProcessing={isProcessing}
                  isSending={!isPaused && isProcessing}
                  isPaused={isPaused}
                  buttonColor={buttonColor}
                  onSettingsClick={() => { setIsModalVisible(true); }}
                  isSettingDisPlay={false}
                  isLoadingRecommend={isLoadingRecommend}
                  selectedKnowledgeBase={selectedKnowledgeBase}
                  knowledgeBases={knowledgeBases}
                  selectedConversationId={selectedConversationId}
                  uploadedFiles={uploadedFiles}
                  setUploadedFiles={setUploadedFiles}
                  handleNewConversation={handleNewConversation}
                  setUploadResult={setUploadResult}
                />
              </StickyInputContainer>
              <StickyDisclaimerContainer
                isSidebarCollapsed={isSidebarCollapsed}
                isConversationSidebarVisible={isConversationSidebarVisible}
              >
                内容由AI生成，请仔细甄别
              </StickyDisclaimerContainer>
            </ChatContainer>
          )}
        </Watermark>
      </div>
    </Layout>
  );
}

export default function PageWithSuspense() {
  return (
    <Suspense fallback={<div>Loading...</div>}>
      <Page />
    </Suspense>
  );
}

const GlobalStyle = createGlobalStyle`
  .ant-layout-footer {
    display: none;
  }
`;

// Styled Components
const ChatContainer = styled.div`
  display: flex;
  flex-direction: column;
  flex-grow: 1;
  overflow: hidden;
  min-height: 100%;
  transition: height 0.3s ease;
  margin: 0 auto;
  @media (max-width: 768px) {
    width: auto;
  }
`;

const StickyInputContainer = styled.div<{
  isSidebarCollapsed: boolean;
  isFaqVisible: boolean;
  isConversationSidebarVisible: boolean
}>`
  position: fixed;
  bottom:${(props) => (props.isFaqVisible ? props.isConversationSidebarVisible ? "50%" : "58%"
    : props.isConversationSidebarVisible ? "33px" : "33px")};
  transform: ${(props) => (props.isFaqVisible ? "translate(-50%,110%)" : "translateX(-50%)")};
  align-items: end;
  align-items: end;
  border-radius: 15px;
  width: 55%;
  left: calc(50% + ${(props) => (props.isSidebarCollapsed ? props.isConversationSidebarVisible ? "160px" : "30px"
    : props.isConversationSidebarVisible ? "250px" : "125px")});
  transition: left 0.3s ease;
  @media (max-width: 768px) {
    width: 95%;
  }
    max-width:800px;
`;

const StickyDisclaimerContainer = styled.div<{ isSidebarCollapsed: boolean;isConversationSidebarVisible: boolean }>`
  position: fixed;
  bottom: -10px;
  color: #8C8C8C;
  font-weight: lighter;
  font-size: 1em;
  margin: 0 auto;
  text-align: center;
  left: calc(50% + ${(props) => (props.isSidebarCollapsed ? props.isConversationSidebarVisible ? "160px" : "30px"
    : props.isConversationSidebarVisible ? "250px" : "125px")});
  transform: translateX(-50%);
  transition: left 0.3s ease;
  padding: 10px 20px;
  border-radius: 8px;
  width: 60%;
`;
