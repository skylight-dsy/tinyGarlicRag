import "katex/dist/katex.min.css";

import { List } from "antd";
import type { TextAreaRef } from "antd/es/input/TextArea";
import React, { useCallback, useEffect, useRef, useState } from "react";
import { Message } from "src/models/message";
import { trpc } from "src/server/trpc/api";
import { debounce } from "src/utils/debounce";
import styled from "styled-components";

import AssistantMessageCard from "./AssistantMessageCard";
import ReportContentPanel from "./Components/ReportContentPanel/index";
import ReportOutlineCard from "./Components/ReportOutlineCard/index";
import UserMessageCardContainer from "./UserMessageCardContainer";

interface MessageListContainerProps {
  isSending: boolean;
  messages: Message[];
  textColor: string;
  iconColor: string;
  assName: string;
  copyIcons: Record<number, React.ReactNode>;
  handleCopyCode: (code: string, index: number | undefined) => void;
  handleLike: (message: Message, index: number) => void;
  handleDislike: (message: Message, index: number) => void;
  setHoveredCodeBlock: (index: number | null) => void;
  setFullReportVisible: React.Dispatch<React.SetStateAction<boolean>>;
  setFullReportLoading: React.Dispatch<React.SetStateAction<boolean>>;
  setFullReportContent: React.Dispatch<React.SetStateAction<string>>;
  handleRetry: (message: Message, index: number) => void;
  togglePanel: (key: string) => void;
  expanded: string | null;
  userName: string | null;
  handleAddAnswer: (message: Message, messageIndex: number) => void;
  messagesEndRef: React.RefObject<HTMLDivElement>;
  scrollContainerRef: React.RefObject<HTMLDivElement>;
  handleEdit: (index: number, isEditing: boolean) => void;
  handleSendEdited: (text: string) => void;
  showReport: boolean;
  fullReportContent?: string;
  fullReportLoading: boolean;
  fullReportVisible?: boolean;
  onCloseReportContent?: () => void;
  onKbChange?: (chapterIdx: number, kbId: string, checked: boolean) => void;
  updateMessages: (conversationId: string, newMessages: Message[]) => void;
  selectedConversationId: string;
  contextCutoff?: number;
  modelName?: string;
  onPreviewFile?: (file: { fileName: string; fileSize?: number; fileType?: string }) => void;
}

const MessageListContainer: React.FC<MessageListContainerProps> = ({
  messages,
  textColor,
  copyIcons,
  handleCopyCode,
  handleLike,
  handleDislike,
  handleRetry,
  messagesEndRef,
  scrollContainerRef,
  setFullReportVisible,
  setFullReportLoading,
  setFullReportContent,
  handleEdit,
  handleSendEdited,
  isSending,
  showReport,
  fullReportContent,
  fullReportLoading,
  fullReportVisible,
  onCloseReportContent,
  onKbChange,
  updateMessages,
  selectedConversationId,
  contextCutoff = 0,
  modelName,
  onPreviewFile,
}) => {
  // 当前编辑框index
  const [editIndex, setEditIndex] = useState<number | null>(null);
  // 编辑框Refs
  const textAreaRefs = useRef<Record<number, TextAreaRef | null>>({});

  const userScrolledUpRef = useRef(false);

  const [expandedStates, setExpandedStates] = useState<Record<number, boolean>>({});
  const [hoveredMessageIndex, setHoveredMessageIndex] = useState<number | null>(null);

  // 使用 ref 记录上一次的 messages 长度，避免不必要的更新
  const prevMessagesLengthRef = useRef(0);

  const debouncedSend = useCallback(
    debounce((index: number) => {
      const value = textAreaRefs.current[index]?.resizableTextArea?.textArea.value;
      if (value !== undefined) {
        handleSendEdited(value);
        handleEdit(index, false);
      }
    }, 500),
    [handleSendEdited, handleEdit],
  );

  // 自动聚焦
  useEffect(() => {
    if (editIndex !== null) {
      textAreaRefs.current[editIndex]?.focus();
      textAreaRefs.current[editIndex]?.resizableTextArea?.textArea.setSelectionRange(-1, -1);
    }
  }, [editIndex]);

  const [expandedDocs, setExpandedDocs] = useState<Record<string, boolean>>({});
  const [expandedDocsState, setExpandedDocsState] = useState<Record<number, boolean>>({});

  const toggleDocItem = useCallback((docIndex: number) => {
    setExpandedDocsState((prevState) => ({
      ...prevState,
      [docIndex]: !prevState[docIndex],
    }));
  }, []);

  // 发送开始时重置"用户上滑"标志，恢复自动滚动
  useEffect(() => {
    if (isSending) {
      userScrolledUpRef.current = false;
    }
  }, [isSending]);

  // 监听滚动容器，检测用户是否手动上滑
  useEffect(() => {
    const container = scrollContainerRef.current;
    if (!container) return;

    const handleScroll = () => {
      const distanceFromBottom = container.scrollHeight - container.scrollTop - container.clientHeight;
      userScrolledUpRef.current = distanceFromBottom > 100;
    };

    container.addEventListener("scroll", handleScroll, { passive: true });
    return () => container.removeEventListener("scroll", handleScroll);
  }, []);

  // 自动滚动 - 监听消息数量和最后一条消息内容（流式输出时内容持续更新）
  const messagesLength = messages.length;
  const lastMessageText = messages[messages.length - 1]?.text ?? "";
  useEffect(() => {
    const container = scrollContainerRef.current;
    if (container && !userScrolledUpRef.current) {
      container.scrollTop = container.scrollHeight;
    }
  }, [messagesLength, lastMessageText]);

  // 切换单个出处展开状态
  const toggleDocExpansion = useCallback((messageIndex: number, docIndex: number) => {
    const key = `${messageIndex}-${docIndex}`;
    setExpandedDocs((prev) => ({
      ...prev,
      [key]: !prev[key],
    }));
  }, []);

  // 修复：只在 messages 长度变化时更新 expandedStates
  useEffect(() => {
    const currentLength = messages.length;
    if (currentLength !== prevMessagesLengthRef.current) {
      // 只为新增的消息设置展开状态
      setExpandedStates((prev) => {
        const newStates = { ...prev };
        for (let i = prevMessagesLengthRef.current; i < currentLength; i++) {
          if (newStates[i] === undefined) {
            newStates[i] = true;
          }
        }
        return newStates;
      });
      prevMessagesLengthRef.current = currentLength;
    }
  }, [messages.length]);

  const toggleExpand = useCallback((index: number) => {
    setExpandedStates((prev) => ({
      ...prev,
      [index]: prev[index] !== undefined ? !prev[index] : false,
    }));
  }, []);

  // 报告相关状态
  const [reportMessageId, setReportMessageId] = useState<number | null>(null);
  const [reportTitle, setReportTitle] = useState<string>("报告");
  const [loadError, setLoadError] = useState<string>("");

  // 查询报告内容
  const { data, isLoading, error, refetch } = trpc.chat.getEssay.useQuery(
    { messageId: reportMessageId! },
    {
      enabled: reportMessageId !== null && fullReportVisible === true,
      retry: 1, // 只重试一次
      retryDelay: 1000,
    },
  );

  // 处理显示完整报告
  const handleShowFullReport = useCallback((title: string, messageId: number) => {
    setReportTitle(title);
    setReportMessageId(messageId);
    setLoadError(""); // 清除之前的错误
    setFullReportContent(""); // 清除之前的内容
    setFullReportVisible(true);
    setFullReportLoading(true);
  }, [setFullReportVisible, setFullReportLoading, setFullReportContent]);

  // 处理关闭报告面板
  const handleCloseReport = useCallback(() => {
    setReportMessageId(null);
    setLoadError("");
    setFullReportContent("");
    setFullReportLoading(false);
    onCloseReportContent?.();
  }, [onCloseReportContent, setFullReportContent, setFullReportLoading]);

  // 处理重试
  const handleRetryLoad = useCallback(() => {
    if (reportMessageId) {
      setLoadError("");
      setFullReportLoading(true);
      refetch();
    }
  }, [reportMessageId, refetch, setFullReportLoading]);

  // 处理查询结果
  useEffect(() => {
    if (!fullReportVisible) {
      return;
    }

    if (isLoading) {
      setFullReportLoading(true);
      return;
    }

    if (error) {
      const errorMessage = error.message || "获取报告失败";
      // 判断是否是报告还在生成中
      if (errorMessage.includes("生成中") || errorMessage.includes("not found")) {
        setLoadError("报告正在生成中，请稍后再试");
      } else {
        setLoadError(errorMessage);
      }
      setFullReportContent("");
      setFullReportLoading(false);
      return;
    }

    if (data) {
      if (data.essay) {
        setFullReportContent(data.essay);
        setLoadError("");
      } else {
        setLoadError("报告内容为空，可能还在生成中");
        setFullReportContent("");
      }
      setFullReportLoading(false);
    }
  }, [data, error, isLoading, fullReportVisible, setFullReportContent, setFullReportLoading]);

  // 当面板关闭时，重置状态
  useEffect(() => {
    if (!fullReportVisible) {
      setReportMessageId(null);
      setLoadError("");
    }
  }, [fullReportVisible]);

  // 使用 useCallback 包装 onChange
  const handleReportChange = useCallback(
    (index: number, newReport: any) => {
      const newMsgs = messages.map((msg, i) =>
        i === index ? { ...msg, report: newReport } : msg,
      );
      updateMessages(selectedConversationId || "", newMsgs);
    },
    [messages, updateMessages, selectedConversationId],
  );

  // 渲染消息项的函数
  const renderMessageItem = useCallback(
    (message: Message, index: number) => {
      let isReportFile = false;
      if (
        index > 0 &&
        messages[index - 1].sender === "user" &&
        messages[index - 1].text === "基于大纲生成文档"
      ) {
        isReportFile = true;
      }

      // 在上下文 cutoff 处渲染分隔线（cutoff 之前的消息不会作为上下文发给大模型）
      const showContextDivider =
        contextCutoff > 0 && contextCutoff === index && contextCutoff < messages.length;

      if (message.report) {
        return (
          <div key={`report-${index}`}>
            {showContextDivider && (
              <ContextClearedDivider key={`divider-${index}`}>上下文已清除</ContextClearedDivider>
            )}
            <ReportOutlineCard
              report={message.report}
              id={message.id ?? 0}
              onKbChange={onKbChange}
              fullReportLoading={fullReportLoading}
              onChange={(newReport) => handleReportChange(index, newReport)}
            />
          </div>
        );
      }

      return (
        <div
          key={`message-${selectedConversationId}-${index}`}
          onMouseEnter={() => setHoveredMessageIndex(index)}
          onMouseLeave={() => setHoveredMessageIndex(null)}
        >
          {showContextDivider && <ContextClearedDivider>上下文已清除</ContextClearedDivider>}
          <ListItem
            style={{
              justifyContent: message.sender === "user" ? "flex-end" : "flex-start",
              alignItems: "flex-start",
              display: "flex",
              border: "none",
            }}
          >
            {message.sender !== "user" && (
              <AssistantMessageCard
                message={message}
                index={index}
                textColor={textColor}
                copyIcons={copyIcons}
                handleCopyCode={handleCopyCode}
                handleLike={handleLike}
                handleDislike={handleDislike}
                handleRetry={handleRetry}
                expandedStates={expandedStates}
                toggleExpand={toggleExpand}
                expandedDocs={expandedDocs}
                expandedDocsState={expandedDocsState}
                toggleDocExpansion={toggleDocExpansion}
                toggleDocItem={toggleDocItem}
                isReportFile={isReportFile}
                setFullReportVisible={setFullReportVisible}
                handleShowFullReport={handleShowFullReport}
                setReportTitle={setReportTitle}
                sourceFiles={
                  index > 0 && messages[index - 1].sender === "user"
                    ? messages[index - 1].fileNames
                    : undefined
                }
                onPreviewFile={onPreviewFile}
              />
            )}

            {message.sender === "user" && (
              <UserMessageCardContainer
                message={message}
                index={index}
                isSending={isSending}
                hoveredMessageIndex={hoveredMessageIndex}
                copyIcons={copyIcons}
                handleCopyCode={handleCopyCode}
                handleEdit={handleEdit}
                setEditIndex={setEditIndex}
                textAreaRef={(el) => {
                  textAreaRefs.current[index] = el;
                }}
                debouncedSend={debouncedSend}
                onPreviewFile={onPreviewFile}
              />
            )}
          </ListItem>
        </div>
      );
    },
    [
      messages,
      selectedConversationId,
      textColor,
      copyIcons,
      handleCopyCode,
      handleLike,
      handleDislike,
      handleRetry,
      expandedStates,
      toggleExpand,
      expandedDocs,
      expandedDocsState,
      toggleDocExpansion,
      toggleDocItem,
      setFullReportVisible,
      handleShowFullReport,
      isSending,
      hoveredMessageIndex,
      handleEdit,
      debouncedSend,
      onKbChange,
      fullReportLoading,
      handleReportChange,
      contextCutoff,
      onPreviewFile,
    ],
  );

  // 分栏显示
  if (fullReportVisible) {
    return (
      <SplitLayout $fullReportVisible={fullReportVisible}>
        <LeftPanel>
          <MessageContainer $fullReportVisible={fullReportVisible}>
            <List
              locale={{ emptyText: " " }}
              dataSource={messages}
              renderItem={renderMessageItem}
            />
            <div ref={messagesEndRef} />
          </MessageContainer>
        </LeftPanel>
        <ReportContentPanel
          reportTitle={reportTitle}
          fullReportContent={fullReportContent}
          onCloseReportContent={handleCloseReport}
          fullReportLoading={fullReportLoading}
          isStatic={!!reportMessageId && !!data?.essay}
          loadError={loadError}
          onRetry={handleRetryLoad}
          messageId={reportMessageId ?? undefined}
          modelName={modelName}
        />
      </SplitLayout>
    );
  }

  // 单栏模式
  return (
    <MessageContainer $showReport={showReport}>
      <List
        locale={{ emptyText: " " }}
        dataSource={messages}
        renderItem={renderMessageItem}
      />
      <div ref={messagesEndRef} />
    </MessageContainer>
  );
};

const SplitLayout = styled.div<{ $fullReportVisible: boolean }>`
  display: flex;
  height: ${({ $fullReportVisible }) => ($fullReportVisible ? "100%" : "80vh")};
`;

const LeftPanel = styled.div`
  flex: 1 1 0;
  min-width: 0;
  background: #f7f8fa;
  border-right: 1px solid #eee;
  overflow: auto;
  position: relative;
`;

const MessageContainer = styled.div<{ $fullReportVisible?: boolean; $showReport?: boolean }>`
  position: relative;
  flex-grow: 1;
  padding-bottom: ${({ $fullReportVisible, $showReport }) =>
    $fullReportVisible ? "0" : $showReport ? "180px" : "180px"};
  width: 95%;
  max-width: 800px;
  margin: 0 auto;
  background: ${({ theme }) => (theme.dark ? "#333" : "transparent")};
  color: ${({ theme }) => (theme.dark ? "#fff" : "#000")};
  transition: height 0.5s ease;
  overflow: auto;

  ${({ $fullReportVisible }) =>
    $fullReportVisible &&
    `
    scrollbar-width: none;
    -ms-overflow-style: none;
    &::-webkit-scrollbar {
      display: none;
    }
  `}
`;

const ListItem = styled(List.Item)`
  & > .ant-list-item {
    border: none;
  }
`;

const ContextClearedDivider = styled.div`
  display: flex;
  align-items: center;
  gap: 12px;
  margin: 20px 0 12px;
  color: #9aa3b0;
  font-size: 12px;
  user-select: none;

  &::before,
  &::after {
    content: "";
    flex: 1;
    height: 1px;
    background: linear-gradient(
      to right,
      transparent,
      #d9dde4 20%,
      #d9dde4 80%,
      transparent
    );
  }

  &::after {
    background: linear-gradient(
      to left,
      transparent,
      #d9dde4 20%,
      #d9dde4 80%,
      transparent
    );
  }
`;

export default MessageListContainer;
