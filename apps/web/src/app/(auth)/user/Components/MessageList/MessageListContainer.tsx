import "katex/dist/katex.min.css";

import { List } from "antd";
import type { TextAreaRef } from "antd/es/input/TextArea";
import React, { useCallback, useEffect, useRef, useState } from "react";
import { Message } from "src/models/message";
import { trpc } from "src/server/trpc/api";
import { debounce } from "src/utils/debounce";
import styled from "styled-components";

import AssistantMessageCard from "./AssistantMessageCard";
import ReportContentPanel from "./Components/ReportContentPanel";
import ReportOutlineCard from "./ReportOutlineCard";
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
}) => {

  // 当前编辑框index
  const [editIndex, setEditIndex] = useState<number | null>(null);
  // 编辑框Refs
  const textAreaRefs = useRef<Record<number, TextAreaRef | null>>({});

  const isAtBottomRef = useRef(true);

  const [expandedStates, setExpandedStates] = useState<Record<number, boolean>>({});
  const [hoveredMessageIndex, setHoveredMessageIndex] = useState<number | null>(null);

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
  const toggleDocItem = (docIndex: number) => {
    setExpandedDocsState((prevState) => ({
      ...prevState,
      [docIndex]: !prevState[docIndex],
    }));
  };

  // 判断消息列表底部元素是否出现
  useEffect(() => {
    const messagesEnd = messagesEndRef.current;
    const observer = new IntersectionObserver(
      ([entry]) => {
        isAtBottomRef.current = entry.isIntersecting;
      },
    );

    if (messagesEnd) {
      observer.observe(messagesEnd);
    }

    return () => {
      if (messagesEnd) {
        observer.unobserve(messagesEnd);
      }
    };
  }, []);

  // 自动滚动
  useEffect(() => {
    const messagesEnd = messagesEndRef.current;
    if (messagesEnd && isAtBottomRef.current) {
      messagesEnd.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages]);

  // 切换单个出处展开状态
  const toggleDocExpansion = (messageIndex: number, docIndex: number) => {
    const key = `${messageIndex}-${docIndex}`;
    setExpandedDocs((prev) => ({
      ...prev,
      [key]: !prev[key],
    }));
  };

  // 监听 messages 变化，确保默认展开
  useEffect(() => {
    const initialStates: Record<number, boolean> = {};
    messages.forEach((_, index) => {
      initialStates[index] = true;
    });
    setExpandedStates(initialStates);
  }, [messages]);

  const toggleExpand = (index: number) => {
    setExpandedStates((prev) => ({
      ...prev,
      [index]: prev[index] !== undefined ? !prev[index] : false,
    }));
  };
  const [reportMessageId, setReportMessageId] = useState<number | null>(null);
  const [reportTitle, setReportTitle] = useState<string>("报告");

  const { data, isLoading, error } = trpc.chat.getEssay.useQuery(
    { messageId: reportMessageId! },
    { enabled: reportMessageId !== null },
  );

  const handleShowFullReport = (title: string, messageId: number) => {
    setReportTitle(title);
    setReportMessageId(messageId);
    setFullReportVisible(true);
    setFullReportLoading(true);
  };

  useEffect(() => {
    if (data) {
      setFullReportContent(data.essay ?? "报告内容为空");
      setFullReportLoading(false);
    }
    if (error) {
      setFullReportContent("获取报告全文失败");
      setFullReportLoading(false);
    }
  }, [data, error]);


  // 分栏显示
  if (fullReportVisible) {
    return (
      <SplitLayout fullReportVisible={fullReportVisible}>
        <LeftPanel>
          <MessageContainer fullReportVisible={fullReportVisible}>
            <List
              locale={{ emptyText: " " }}
              dataSource={messages}
              renderItem={(message: Message, index: number) => {
                let isReportFile = false;
                if (
                  index > 0 &&
      messages[index - 1].sender === "user" &&
      messages[index - 1].text === "基于大纲生成文档"
                ) {
                  isReportFile = true;
                }

                if ((message).report) {
                  return (
                    <div key={`report-${index}`}>
                      <ReportOutlineCard
                        report={(message).report}
                        id={message.id ?? 0}
                        onKbChange={onKbChange}
                        fullReportLoading={fullReportLoading}
                        onChange={(newReport) => {
                          // 用 updateMessages 替换 setMessages
                          const newMsgs = messages.map((msg, i) =>
                            i === index ? { ...msg, report: newReport } : msg,
                          );
                          updateMessages(selectedConversationId || "", newMsgs);
                        }}
                      />
                    </div>
                  );
                }
                return (
                  <div
                    key={`message-${selectedConversationId}-${index}`} // {message.text}
                    onMouseEnter={() => setHoveredMessageIndex(index)}
                    onMouseLeave={() => setHoveredMessageIndex(null)}
                  >
                    <ListItem
                      style={{
                        justifyContent:
                          message.sender === "user" ? "flex-end" : "flex-start",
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
                          setFullReportVisible={setFullReportVisible} // 传递给 AssistantMessageCard
                          handleShowFullReport={handleShowFullReport} // 传递给 AssistantMessageCard
                          setReportTitle={setReportTitle}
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
                          textAreaRef={(el) => { textAreaRefs.current[index] = el; }}
                          debouncedSend={debouncedSend}
                        />
                      )}
                    </ListItem>
                  </div>
                );
              }}
            />
            <div ref={messagesEndRef} />
          </MessageContainer>
        </LeftPanel>
        <ReportContentPanel
          reportTitle={reportTitle}
          fullReportContent={fullReportContent}
          onCloseReportContent={onCloseReportContent}
          fullReportLoading={fullReportLoading} // 是否加载全量报告
          isStatic={!!reportMessageId}
        />
      </SplitLayout>
    );
  }

  // 单栏模式
  return (
    <MessageContainer showReport={showReport}>
      <List
        locale={{ emptyText: " " }}
        dataSource={messages}
        renderItem={(message: Message, index: number) => {
          let isReportFile = false;
          if (
            index > 0 &&
      messages[index - 1].sender === "user" &&
      messages[index - 1].text === "基于大纲生成文档"
          ) {
            isReportFile = true;
          }
          if ((message).report) {
            return (
              <div key={`report-${index}`}>
                <ReportOutlineCard
                  report={(message).report}
                  id={message.id ?? 0}
                  onKbChange={onKbChange}
                  fullReportLoading={fullReportLoading} // 是否加载全量报告
                  onChange={(newReport) => {
                    // 用 updateMessages 替换 setMessages
                    const newMsgs = messages.map((msg, i) =>
                      i === index ? { ...msg, report: newReport } : msg,
                    );
                    updateMessages(selectedConversationId || "", newMsgs);
                  }}
                />
              </div>
            );
          }
          return (
            <div
              key={`message-${selectedConversationId}-${index}`} // {message.text}
              onMouseEnter={() => setHoveredMessageIndex(index)}
              onMouseLeave={() => setHoveredMessageIndex(null)}
            >
              <ListItem
                style={{
                  justifyContent:
                    message.sender === "user" ? "flex-end" : "flex-start",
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
                    setFullReportVisible={setFullReportVisible} // 传递给 AssistantMessageCard
                    handleShowFullReport={handleShowFullReport} // 传递给 AssistantMessageCard
                    setReportTitle={setReportTitle}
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
                    textAreaRef={(el) => { textAreaRefs.current[index] = el; }}
                    debouncedSend={debouncedSend}
                  />
                )}
              </ListItem>
            </div>
          );
        }}
      />
      <div ref={messagesEndRef} />
    </MessageContainer>
  );
};


const SplitLayout = styled.div<{ fullReportVisible: boolean }>`
  display: flex;
  height: ${({ fullReportVisible }) => (fullReportVisible ? "100%" : "80vh")};
  // min-height: 600px;
`;

const LeftPanel = styled.div`
  flex: 1 1 0;
  min-width: 0;
  background: #f7f8fa;
  border-right: 1px solid #eee;
  overflow: auto;
  position: relative;
`;


const MessageContainer = styled.div<{ fullReportVisible?: boolean, showReport?: boolean }>`
  position: relative;
  flex-grow: 1;
  padding-bottom: ${({ fullReportVisible, showReport }) => fullReportVisible ? "0" : showReport ? "50px" : "20px"};
  width: 95%;
  max-width: 800px;
  margin: 0 auto;
  background: ${({ theme }) => (theme.dark ? "#333" : "transparent")};
  color: ${({ theme }) => (theme.dark ? "#fff" : "#000")};
  transition: height 0.5s ease;
  overflow: auto;

  // 隐藏滚动条
  ${({ fullReportVisible }) =>
    fullReportVisible &&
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

export default MessageListContainer;
