"use client";

import { CheckOutlined, CopyOutlined } from "@ant-design/icons";
import { Input,Layout, message as antMessage,
  Modal,
  Watermark }
  from "antd";
import { useSearchParams } from "next/navigation";
import { Suspense,useEffect, useRef, useState } from "react";
import NewConversationModal from "src/components/chat/NewChatModal";
import { NotFoundPage } from "src/components/NotFoundPage";
import KnowledgeBaseSidebar from "src/components/tinyGarlic/KnowledgeBaseSidebar";
import MessageListContainer from "src/components/tinyGarlic/MessageListContainer";
import FaqSection from "src/components/tinyGarlic/QuestionSection";
import TextAreaWithButton from "src/components/tinyGarlic/TextAreaWithButton";
import { Message } from "src/models/message";
import { trpc } from "src/server/trpc/api";
import { useUserStore } from "src/store/userStore";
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
import { deleteMessagesFromDB, getAllMessages, saveMessagesToDB } from "src/utils/chat/indexedDBUtils";
import { handleSend } from "src/utils/chatHandler";
import { CONVERSATION_SET } from "src/utils/constants";
import styled, { createGlobalStyle } from "styled-components";

interface History {
  role: string;
  content: string;
}

function Page() {
  const searchParams = useSearchParams();
  const [inputValue, setInputValue] = useState("");
  // 控制消息暂停/继续
  const [isPaused, setIsPaused] = useState(false);

  const [rename,setRename] = useState("");
  const renameRef = useRef<string>("");

  // 在每次输入时更新 rename 和 ref
  const handleRenameChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newRename = e.target.value;
    setRename(e.target.value);
    renameRef.current = newRename; // 更新 ref
  };

  const [messages, setMessages] = useState<Message[]>([]);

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
    { id: number; name: string;
      conversations: { id: string; name: string;apiKey: string;dialogID: string | undefined }[] }[]
  >([]);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [isModalVisible, setIsModalVisible] = useState(false);
  const [conversationsMessages, setConversationsMessages] = useState<Map<string, Message[]>>(new Map());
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


  if (!searchParams) {
    // 跳转不可访问页面
    return <NotFoundPage />;
  }

  // 历史记录
  useEffect(() => {
    async function loadMessages() {
      const data = await getAllMessages();
      setConversationsMessages(data);
    }

    loadMessages();
  }, []);

  useEffect(() => {
    async function saveMessages() {
      for (const [key, messages] of conversationsMessages.entries()) {
        await saveMessagesToDB(key, messages);
      }
    }

    saveMessages();
  }, [conversationsMessages]);

  useEffect(() => {
    if (selectedConversationId) {
      const currentMessages = conversationsMessages.get(selectedConversationId) || [];
      setIsFaqVisible(currentMessages.length === 0); // 如果当前对话的消息为空，显示 FAQ；否则隐藏
    } else {
      setIsFaqVisible(true); // 未选择任何对话时显示 FAQ
    }
  }, [selectedConversationId, conversationsMessages]);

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
    if (!isLoading && queuedMessages.length > 0) {
      const nextMessage = queuedMessages.shift()!;
      setMessages((prevMessages) => [...prevMessages, nextMessage]);
      setQueuedMessages(queuedMessages);
      handleSendMessage(nextMessage.text, 0,selectedConversationId); // 自动发送下一条消息
    }
  }, [isLoading, queuedMessages]);

  // 存储对话记录
  const putQuestion = trpc.knowledge.saveUserConversation.useMutation();

  // 计算Token生成
  const putSpeed = trpc.chat.createTokenSpeedEntry.useMutation();

  // 储存未回答问题记录
  const putNoAnswer = trpc.chat.createUnansweredQuestion.useMutation();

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

      console.log(knowledgeBases[0],"knowledgeBases");

      console.log(selectedKnowledgeBase);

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

    console.log(conversationId);

    const currentMessages = conversationsMessages.get(conversationId) || [];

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
        setConversationsMessages((prevConversations) => {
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
  const updateMessageFeedback = (
    text: string,
    feedbackGiven: boolean,
    liked?: boolean,
    disliked?: boolean,
  ) => {
    if (!selectedConversationId) {
      console.warn("未选中会话，无法更新反馈状态");
      return;
    }

    setConversationsMessages((prevConversations) => {
      const currentMessages = prevConversations.get(selectedConversationId) || [];
      const updatedMessages = currentMessages.map((msg) =>
        msg.text === text ? { ...msg, feedbackGiven, liked, disliked } : msg,
      );
      return new Map(prevConversations.set(selectedConversationId, updatedMessages));
    });
  };

  const putDislikeQuestion = trpc.knowledge.putDislikeQuestion.useMutation();

  // 复制
  const handleCopyCode = async (code: string, index: number | undefined = undefined) => {
    try {
      await navigator.clipboard.writeText(code);
      antMessage.success("复制成功！");
      if (index === undefined) return;
      setCopyIcons((prev) => ({ ...prev, [index]: <CheckOutlined /> }));
      setTimeout(() => setCopyIcons((prev) => ({ ...prev, [index]: <CopyOutlined /> })), 3000);
    } catch (err) {
      antMessage.error("浏览器不支持，请用HTTPS协议访问本网站！");
    }
  };

  const togglePanel = (key: string) => {
    setExpanded(expanded === key ? null : key);
  };

  // 重发消息
  const handleRetry = (message: Message, index: number) => {
    // 找到与当前助手消息对应的用户消息
    const correspondingUserMessage = conversationsMessages?.get(selectedConversationId || "")?.[index - 1];

    // 确保找到的消息是用户发送的
    if (correspondingUserMessage && correspondingUserMessage.sender === "user") {
      handleSendMessage(correspondingUserMessage.text, 0.1,selectedConversationId); // 重新发送用户消息
    }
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

  // 1. 存储用户选择的信息到 localStorage
  useEffect(() => {
    if (username && selectedKnowledgeBase !== null && selectedConversationId !== null) {
      const userData = {
        username,
        selectedKnowledgeBase,
        selectedConversationId,
      };
      localStorage.setItem(username, JSON.stringify(userData));
    }
  }, [username, selectedKnowledgeBase, selectedConversationId]);

  // 2. 页面加载时检查 localStorage 并恢复状态
  useEffect(() => {
    if (username) {
      const savedData = localStorage.getItem(username);

      if (savedData) {
        const { selectedKnowledgeBase, selectedConversationId } = JSON.parse(savedData);

        // 检查智能体是否存在
        const isKnowledgeBaseValid = knowledgeBases.some((kb) => kb.id === selectedKnowledgeBase);

        if (isKnowledgeBaseValid) {
          // 检查对话是否存在
          const isConversationValid = knowledgeBases
            .find((kb) => kb.id === selectedKnowledgeBase)
            ?.conversations.some((conv) => conv.id === selectedConversationId);

          if (isConversationValid) {
            // 智能体和对话均有效，恢复状态
            setSelectedKnowledgeBase(selectedKnowledgeBase);
            setSelectedConversationId(selectedConversationId);
          }
        }
      }
    }
  }, [username, knowledgeBases]);

  // 新建对话
  const createConversation = trpc.chat.createConversation.useMutation();

  // 新建对话
  const handleNewConversation = async () => {
    try {
      if (selectedKnowledgeBase === null) {
        antMessage.error("您好像未选择智能体");
        return;
      }

      const response = await createConversation.mutateAsync(
        {
          ...CONVERSATION_SET,
          knowledgeBaseId: selectedKnowledgeBase,
        },
      );

      if (response.status === "success") {
        antMessage.success("对话创建成功");
        setIsModalVisible(false);
        // 更新特定智能体下的对话列表
        setKnowledgeBases((prev) =>
          prev.map((kb) =>
            kb.id === selectedKnowledgeBase
              ? {
                ...kb,
                conversations: [
                  ...kb.conversations,
                  { id: response.conversationId, name: "新的对话",
                    apiKey: response.token,dialogID:response.dialogID },
                ],
              }
              : kb,
          ),
        );

        setSelectedConversationId(response.conversationId); // 设置为新创建的对话 ID
      } else {
        antMessage.error("创建对话失败");
      }
    } catch (error: any) {
      antMessage.error("创建对话失败" + ":" + error.message);
    }
  };

  // 删除对话
  const deleteConversation = trpc.chat.deleteConversation.useMutation();
  const handleDeleteConversation = (conversationId: string) => {
    Modal.confirm({
      title: "确认删除对话",
      content: "您确定要删除此对话吗？该操作不可恢复。",
      okText: "删除",
      cancelText: "取消",
      onOk: async () => {
        try {
          // 删除对话记录
          await deleteMessagesFromDB(conversationId);

          // 调用后端 API 删除对话
          const response = await deleteConversation.mutateAsync({ conversationId });

          if (response.status === "success") {
            antMessage.success("对话已删除");

            // 更新本地状态
            setKnowledgeBases((prev) =>
              prev.map((kb) => ({
                ...kb,
                conversations: kb.conversations.filter((conv) => conv.id !== conversationId),
              })),
            );

            // 如果当前选中的对话被删除，则清空选中状态
            if (selectedConversationId === conversationId) {
              setSelectedConversationId(null);
            }
          } else {
            antMessage.error("删除失败，请稍后再试");
          }
        } catch (error: any) {
          antMessage.error(`删除操作发生错误:${error}`);
        }
      },
    });
  };

  // 重命名对话
  const renameConversation = trpc.chat.renameConversation.useMutation();

  const handleRenameConversation = (conversationId: string) => {
    Modal.confirm({
      title: "重命名对话",
      content: (
        <Input
          onChange={handleRenameChange} // 监听输入变化
          placeholder="请输入新的对话名称"
        />
      ),
      okText: "确定",
      cancelText: "取消",
      onOk: async () => {
        const newName = renameRef.current.trim(); // 使用 ref 获取最新值
        if (!newName) {
          antMessage.error("对话名称不能为空");
          return;
        }

        try {
          const response = await renameConversation.mutateAsync({
            conversationId,
            newName,
          });

          if (response.status === "success") {
            antMessage.success("对话名称修改成功");

            // 更新本地状态
            setKnowledgeBases((prev) =>
              prev.map((kb) => ({
                ...kb,
                conversations: kb.conversations.map((conv) =>
                  conv.id === conversationId ? { ...conv, name: newName } : conv,
                ),
              })),
            );
          } else {
            antMessage.error("重命名失败，请稍后再试");
          }
        } catch (error) {
          antMessage.error("重命名时发生错误，请稍后再试");
        }
      },
      onCancel: () => {
        // 确保在取消时清空输入框
        setRename("");
      },
    });
  };

  const changeConversationSet = trpc.chat.changeDialogSet.useMutation();
  // 改变对话参数
  const handleChangeConversationSet = async (dialogSet) => {

    const dialogId = knowledgeBases
      .flatMap((kb) => kb.conversations) // 扁平化所有的对话
      .find((conversation) => conversation.id === selectedConversationId)?.dialogID;

    if (!dialogId) {
      antMessage.error("此对话创建时早于数据库更新，不支持此方法!");
      return;
    }

    if (!selectedKnowledgeBase) {
      antMessage.error("未选择智能体!");
      return;
    }

    try {
      // 使用对象展开运算符直接传递 dialogSet
      await changeConversationSet.mutateAsync({
        ...dialogSet,
        dialogId:dialogId,
        knowledgeBaseId:selectedKnowledgeBase,
      });
      antMessage.success("对话参数已成功更新！");
      setIsModalVisible(false); // 关闭模态框
    } catch (error: any) {
      antMessage.error("更新对话参数失败: " + (error.message || error));
    }
  };

  // 提交答案
  const saveQA = trpc.docs.submitAnswerMethod.useMutation();
  const handleSaveQA = async (message: Message, messageIndex: number) => {
    const question = conversationsMessages.get(selectedConversationId || "")?.[messageIndex - 1].text || "";
    const answer = message.text || "";

    try {
      await saveQA.mutateAsync({
        answer,
        question,
        kbName: knowledgeBases.find((kb) => kb.id === selectedKnowledgeBase)?.name ?? "",
      });
      antMessage.success("答案已成功添加到智能体！");
    } catch (error: any) {
      antMessage.error("添加答案失败:" + error);
    }

  };

  // // 获取FAQ的封面图片
  // const { isLoading:isGetUserKnowledgeBaseConfigLoading,data:knowledgeConfig }
  //  = trpc.user.getUserKnowledgeBaseConfig.useQuery();

  return (
    <Layout style={{ marginLeft: isSidebarCollapsed ? "80px" : "250px" }}>
      <GlobalStyle />
      <div style={{ background: backgroundColor, width:"100%" }}>
        <Watermark style={{ height: "100%" }} content={""}>
          <div style={{
            height: "100%", backgroundImage:"url('/小北.png'),url('/学长.png')",
            backgroundRepeat:"no-repeat", backgroundPosition:"0 70%,100% 100%",
            backgroundSize: backgroundSize,backgroundAttachment:"fixed",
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
                messages={conversationsMessages.get(selectedConversationId || "") || []}
                textColor={textColor}
                iconColor={iconColor}
                copyIcons={copyIcons}
                handleCopyCode={handleCopyCode}
                handleLike={(message,index) => handleLike(message,handleFeedback, index,
                  conversationsMessages.get(selectedConversationId || "") || [],
                  updateMessageFeedback,selectedKnowledgeBase ?? 0)}
                handleDislike={(message, index) =>
                  handleDislike(message, index, conversationsMessages.get(selectedConversationId || "")
                   || [], updateMessageFeedback, putDislikeQuestion,selectedKnowledgeBase ?? 0)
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
                小蒜提供的信息仅供参考，还请您仔细甄别核实。 未名小蒜 ©{new Date().getFullYear()}
              </StickyDisclaimerContainer>
            </ChatContainer>
            <NewConversationModal
              visible={isModalVisible}
              onOk={handleChangeConversationSet}
              onCancel={() => setIsModalVisible(false)}
            />
            <div ref={messagesEndRef} style={{ position:"absolute",bottom:"-50px" }} />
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
  height: 100%;
  width: 100%;
  max-width: 1200px;
`;

const StickyInputContainer = styled.div<{ isSidebarCollapsed: boolean }>`
  position: fixed;
  bottom: 20px;
  background: #fff;
  box-shadow: 0 -2px 8px rgba(0, 0, 0, 0.1);
  display: flex;
  align-items: end;
  border-radius: 10px;
  width: 60%;
  max-width: 1200px;
  left: calc(50% + ${(props) => (props.isSidebarCollapsed ? "30px" : "125px")});
  transform: translateX(-50%);
  transition: left 0.3s ease;
`;

const StickyDisclaimerContainer = styled.div<{ isSidebarCollapsed: boolean }>`
  position: fixed;
  bottom: -14px;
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
  max-width: 1200px;
`;
