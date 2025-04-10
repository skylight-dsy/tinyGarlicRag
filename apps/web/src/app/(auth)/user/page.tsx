"use client";

import { Layout, message as antMessage,
  Watermark }
  from "antd";
import { useSearchParams } from "next/navigation";
import { Suspense,useEffect, useRef, useState } from "react";
import KnowledgeBaseSidebar from "src/app/(auth)/user/Components/KnowledgeBaseSidebar";
import MessageListContainer from "src/app/(auth)/user/Components/MessageListContainer";
import FaqSection from "src/app/(auth)/user/Components/QuestionSection";
import TextAreaWithButton from "src/app/(auth)/user/Components/TextAreaWithButton";
import NewConversationModal from "src/components/chat/NewChatModal";
import { NotFoundPage } from "src/components/NotFoundPage";
import { Message } from "src/models/message";
import { trpc } from "src/server/trpc/api";
import { useUserStore } from "src/store/userStore";
import { KnowledgeBase } from "src/types/knowledgeBase";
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
import { handleSend } from "src/utils/chatHandler";
import styled, { createGlobalStyle } from "styled-components";

import { useConversationActions } from "./Hooks/useConversationActions";
import { useMessageActions } from "./Hooks/useMessageActions";
interface History {
  role: string;
  content: string;
}

function Page() {
  const searchParams = useSearchParams();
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
  const [knowledgeBases, setKnowledgeBases] = useState<
    KnowledgeBase[]
  >([]);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [isModalVisible, setIsModalVisible] = useState(false);
  const [selectedConversationId, setSelectedConversationId] = useState<string | null>(null);
  const [loadedKnowledgeBases, setLoadedKnowledgeBases] = useState<number[]>([]);
  const [hasFetchedKnowledgeBases, setHasFetchedKnowledgeBases] = useState(false);

  // 用来引用消息列表底部的一个空 div
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // 是否响应？
  const [isLoading, setIsLoading] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false); // 新增状态，表示是否正在处理消息

  // 新增：维护一个状态对象来记录每条消息的复制按钮状态
  const [copyIcons, setCopyIcons] = useState<Record<number, React.ReactNode>>({});

  // 创建一个 useRef 来保存 isPaused 的状态
  const isPausedRef = useRef(false);

  const abortControllerRef = useRef<AbortController | null>(null);

  // 背景图片自适应
  const [backgroundSize, setBackgroundSize] = useState<string>("auto");

  const { username } = useUserStore(); // 获取用户名、角色和清除用户状态的方法

  const { data: conversationMessages } =
  trpc.knowledge.getUserConversation.useQuery(
    { conversationId: selectedConversationId ?? "" },
    { enabled: !!selectedConversationId }, // 仅在 conversationId 存在时请求数据
  );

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

  // **转换后端数据为 Message 格式**
  useEffect(() => {
    if (conversationMessages?.data && selectedConversationId) {
    // 将后端数据转换为 Message 格式
      const formattedMessages: Message[] = conversationMessages.data.flatMap(
        (conv) => [
          {
            sender: "user",
            text: conv.question,
            isEnd: true,
            isEditing: false,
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

  // 储存未回答问题记录
  const putNoAnswer = trpc.chat.createUnansweredQuestion.useMutation();
  // 重命名对话
  const renameConversation = trpc.chat.renameConversation.useMutation();
  const handleSendMessage = async (text: string, tem: number, conversationId: string | null) => {

    if (!text.trim()) {
      antMessage.warning("不能发送空消息哦");
      return;
    }

    let apiKey: string | undefined = undefined;

    // 如果没有选中会话 ID，自动创建新会话
    if (!conversationId) {
      const targetKnowledgeBase = selectedKnowledgeBase
        ? knowledgeBases.find((kb) => kb.id === selectedKnowledgeBase)
        : knowledgeBases[0]; // 如果没有选中智能体，使用第一个智能体
      if (!targetKnowledgeBase) {
        antMessage.error("智能体列表为空，无法创建会话");
        return;
      }

      try {
        const conversationTitle = text.slice(0, 10); // 消息的前 10 个字符作为会话标题
        const response = await createConversation.mutateAsync({
          conversationName: conversationTitle,
          knowledgeBaseId: targetKnowledgeBase.id,
          top_n: 6, // 默认值，按需调整
          top_k: 1024, // 默认值，按需调整
          similarity_threshold: 0.1, // 默认值，按需调整
          vector_similarity_weight: 0.3, // 默认值，按需调整
        });

        if (response.status === "success") {
          antMessage.success("已自动创建新会话");
          setSelectedKnowledgeBase(targetKnowledgeBase.id); // 将目标智能体设置为当前选中
          setSelectedConversationId(response.conversationId);

          // 更新智能体的会话列表
          setKnowledgeBases((prev) =>
            prev.map((kb) =>
              kb.id === targetKnowledgeBase.id
                ? {
                  ...kb,
                  conversations: [
                    ...kb.conversations,
                    { id: response.conversationId, name: conversationTitle,
                      apiKey: response.token,dialogID:response.dialogID },
                  ],
                }
                : kb,
            ),
          );
          conversationId = response.conversationId; // 使用新创建的会话 ID
          apiKey = response.token;
        } else {
          antMessage.error("自动创建会话失败");
          return;
        }
      } catch (error) {
        antMessage.error("创建会话时发生错误，请稍后再试");
        return;
      }
    }
    const currentMessages = messages.get(conversationId) || [];

    // 构造历史记录
    const history: History[] = currentMessages
      .filter((msg) => msg.sender !== "loading")
      .map((msg) => ({ role: msg.sender === "user" ? "user" : "assistant", content: msg.text }));

    if (currentMessages.length <= 2) {
      const newConversationName = text.slice(0, 10);
      await renameConversation.mutateAsync({
        conversationId,
        newName: newConversationName,
      });
      setKnowledgeBases((prev) =>
        prev.map((kb) => ({
          ...kb,
          conversations: kb.conversations.map((conv) =>
            conv.id === conversationId ? { ...conv, name: newConversationName } : conv,
          ),
        })),
      );
    }

    handleSend(
      text,
      isProcessing,
      setIsLoading,
      setIsProcessing,
      setInputValue,
      isPausedRef,
      (updateCallback) => {
        // 更新特定对话的消息列表
        setMessages((prevConversations) => {
          const updatedMessages = updateCallback(currentMessages);
          return new Map(prevConversations.set(conversationId, updatedMessages));
        });
      },
      currentMessages,
      setIsFaqVisible,
      abortControllerRef,
      scrollToBottom,
      setIsPaused,
      knowledgeBases.find((kb) => kb.id === selectedKnowledgeBase)?.name ?? "",
      putQuestion,
      putSpeed,
      putNoAnswer,
      conversationId ?? "",
      apiKey ?? knowledgeBases
        .find((kb) => kb.id === selectedKnowledgeBase)
        ?.conversations.find((conv) => conv.id === conversationId)?.apiKey ?? "",
      history,
    );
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
      enabled: !hasFetchedKnowledgeBases, // 仅在页面初次加载时启用
    },
  );

  useEffect(() => {
    if (knowledgeBaseStatus === "success" && knowledgeBaseData) {
      const knowledgeBaseList = knowledgeBaseData.data.map((kb) => ({
        id: kb.id,
        name: kb.name,
        conversations: [], // 初始时没有对话
      }));
      setKnowledgeBases(knowledgeBaseList);

      if (!selectedKnowledgeBase) {
        setSelectedKnowledgeBase(knowledgeBaseList[0]?.id || null);
      }

      setHasFetchedKnowledgeBases(true); // 确保不会再次触发
    } else if (knowledgeBaseStatus === "error") {
      antMessage.error("加载智能体失败");
    }
  }, [knowledgeBaseData, knowledgeBaseStatus]);

  // 获取选定智能体的对话
  const { data: conversationData, status: conversationStatus } = trpc.chat.getUserConversationsInKnowledgeBase.useQuery(
    { knowledgeBaseId: selectedKnowledgeBase ?? 0 },
    {
      enabled: selectedKnowledgeBase !== null && !loadedKnowledgeBases.includes(selectedKnowledgeBase),
    },
  );

  useEffect(() => {
    if (conversationStatus === "success" && conversationData) {
      setKnowledgeBases((prev) =>
        prev.map((kb) =>
          kb.id === selectedKnowledgeBase
            ? {
              ...kb,
              conversations: conversationData.data.map((conv) => ({
                id: conv.id,
                name: conv.name,
                apiKey: conv.apiKey,
                dialogID:conv.dialogId,
              })),
            }
            : kb,
        ),
      );

      if (selectedKnowledgeBase && !loadedKnowledgeBases.includes(selectedKnowledgeBase)) {
        setLoadedKnowledgeBases((prev) => [...prev, selectedKnowledgeBase]);
      }
    } else if (conversationStatus === "error") {
      antMessage.error("加载对话失败");
    }
  }, [conversationData, conversationStatus, selectedKnowledgeBase]);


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

  // 背景图片的自适应
  useEffect(() => {
    const updateBackgroundSize = () => {
      if (window.innerWidth <= 768) {
        setBackgroundSize("contain");
      } else {
        setBackgroundSize("auto");
      }
    };

    updateBackgroundSize();

    window.addEventListener("resize", updateBackgroundSize);

    return () => window.removeEventListener("resize", updateBackgroundSize);
  }, []);

  // 新建对话
  const createConversation = trpc.chat.createConversation.useMutation();

  const {
    handleNewConversation,
    handleDeleteConversation,
    handleRenameConversation,
    handleChangeConversationSet,
    handleSaveQA,
  } = useConversationActions({
    selectedKnowledgeBase,
    setKnowledgeBases,
    knowledgeBases,
    setSelectedConversationId,
    setIsModalVisible,
    selectedConversationId,
    conversationsMessages:messages,
  });

  return (
    <Layout style={{ marginLeft: isSidebarCollapsed ? "80px" : "250px",height:"calc(100vh - 64px)" }}>
      <GlobalStyle />
      <div style={{ background: backgroundColor, width:"100%" }}>
        <Watermark style={{ height: "100%" }} content={""}>
          <div style={{
            height: "100%", backgroundImage:"url('/学长.png')",
            backgroundRepeat:"no-repeat", backgroundPosition:"0 70%,100% 100%",
            backgroundSize: backgroundSize,backgroundAttachment:"fixed",
            overflow: "auto",
          }}
          >

            <KnowledgeBaseSidebar
              knowledgeBases={knowledgeBases}
              selectedKnowledgeBase={selectedKnowledgeBase}
              selectedConversationId={selectedConversationId}
              isSidebarCollapsed={isSidebarCollapsed}
              onCollapse={setIsSidebarCollapsed}
              onKnowledgeBaseChange={(id) => setSelectedKnowledgeBase(id)}
              onConversationChange={(id) => setSelectedConversationId(id)}
              onNewConversation={(kbId) => {
                setSelectedKnowledgeBase(kbId);
                handleNewConversation();
              }}
              onDeleteConversation={handleDeleteConversation}
              onRenameConversation={handleRenameConversation}
            />

            <ChatContainer>
              {isFaqVisible && (
                <FaqSection
                  categories={categories}
                  handleLinkClick={handleLinkClick}
                  titleColor={titleColor}
                  fontColor={fontColor}
                />
              )}

              <MessageListContainer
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

              <StickyInputContainer isSidebarCollapsed={isSidebarCollapsed}>
                <TextAreaWithButton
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
                />
              </StickyInputContainer>
              <StickyDisclaimerContainer isSidebarCollapsed={isSidebarCollapsed}>
                小蒜提供的信息仅供参考，还请您仔细甄别核实。
              </StickyDisclaimerContainer>
            </ChatContainer>
            <NewConversationModal
              visible={isModalVisible}
              onOk={handleChangeConversationSet}
              onCancel={() => setIsModalVisible(false)}
            />
          </div>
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
  transition: height 0.3s ease;
  margin: 0 auto;
  @media (max-width: 768px) {
    width: auto;
  }
`;

const StickyInputContainer = styled.div<{
  isSidebarCollapsed: boolean
}>`
  position: fixed;
  bottom: 33px;
  transform: translateX(-50%);
  align-items: end;
  border-radius: 15px;
  width: 55%;
  left: calc(50% + ${(props) => (props.isSidebarCollapsed ? "30px" : "125px")});
  transition: left 0.3s ease;
  @media (max-width: 768px) {
    width: 95%;
  }
    max-width:800px;
`;

const StickyDisclaimerContainer = styled.div<{ isSidebarCollapsed: boolean }>`
  position: fixed;
  bottom: -10px;
  color: #3d3d3d;
  font-weight: lighter;
  font-size: 1em;
  margin: 0 auto;
  text-align: center;
  left: calc(50% + ${(props) => (props.isSidebarCollapsed ? "30px" : "125px")});
  transform: translateX(-50%);
  transition: left 0.3s ease;
  padding: 10px 20px;
  border-radius: 8px;
  width: 60%;
`;
