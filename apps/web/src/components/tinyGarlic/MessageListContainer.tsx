import {
  CopyOutlined,
  DislikeOutlined,
  DownOutlined,
  LikeOutlined,
  RedoOutlined,
  UpOutlined,
} from "@ant-design/icons";
import { Avatar, Button, Card, List, Tooltip } from "antd";
import React, { useState } from "react";
import Markdown from "react-markdown";
import { Prism as SyntaxHighlighter } from "react-syntax-highlighter";
import { vscDarkPlus } from "react-syntax-highlighter/dist/cjs/styles/prism";
import remarkGfm from "remark-gfm";
import TinyGarlicIcon from "src/icons/tinyGarlicIcon";
import { Message } from "src/models/message";
import styled from "styled-components";


interface MessageListContainerProps {
  messages: Message[];
  textColor: string;
  iconColor: string;
  assName: string;
  copyIcons: Record<number, React.ReactNode>;
  handleCopyCode: (code: string, index: number | undefined) => void;
  handleLike: (message: Message) => void;
  handleDislike: (message: Message,index: number) => void;
  setHoveredCodeBlock: (index: number | null) => void;
  handleRetry: (message: Message, index: number) => void;
  togglePanel: (key: string) => void;
  expanded: string | null;
  userName: string | null;
}

const MessageListContainer: React.FC<MessageListContainerProps> = ({
  messages,
  textColor,
  iconColor,
  copyIcons,
  handleCopyCode,
  handleLike,
  handleDislike, // 这里会传递 index
  setHoveredCodeBlock,
  handleRetry,
  togglePanel,
  assName,
  expanded,
  userName,
}) => {

  // 管理出处的整体展开状态
  const [expandedPanel, setExpandedPanel] = useState<string | null>(null);

  // 管理单个出处的展开状态
  const [expandedDocs, setExpandedDocs] = useState<Record<string, boolean>>({});

  // 切换出处整体展开状态
  const togglePanelExpansion = (key: string) => {
    setExpandedPanel(expandedPanel === key ? null : key);
  };

  // 切换单个出处展开状态
  const toggleDocExpansion = (messageIndex: number, docIndex: number) => {
    const key = `${messageIndex}-${docIndex}`;
    setExpandedDocs((prev) => ({
      ...prev,
      [key]: !prev[key],
    }));
  };

  return (
    <MessageContainer>
      <List
        locale={{ emptyText: " " }}
        dataSource={messages}
        renderItem={(message: Message, index: number) => (
          <div key={message.text}>
            <ListItem
              style={{
                justifyContent:
                  message.sender === "user" ? "flex-end" : "flex-start",
                alignItems: "flex-start",
                display: "flex",
                border:"none",
              }}
            >
              {message.sender !== "user" && (
                <div
                  style={{
                    display: "flex",
                    alignItems: "flex-start",
                    flexDirection: "column",
                    gap: "10px",
                    minWidth: "90%",
                  }}
                >
                  <>
                    <div>
                      <Avatar
                        style={{
                          marginRight: "10px",
                          background: "transparent",
                        }}
                        icon={<TinyGarlicIcon />}
                      />
                      <span style={{ marginLeft: "0px", fontWeight: "bolder" }}>
                        {assName}
                      </span>
                    </div>
                    <MessageCard
                      style={{
                        backgroundColor: "#fff",
                        color: textColor,
                        maxWidth: "90%",
                        position: "relative", // 使子元素可以定位
                      }}
                    >
                      <Markdown
                        remarkPlugins={[remarkGfm]}
                        components={{
                          code({ children, className, node, ...props }) {
                            const match = /language-(\w+)/.exec(
                              className || "",
                            );
                            return match ? (
                              <CodeBlockContainer
                                onMouseEnter={() =>
                                  setHoveredCodeBlock(index)
                                }
                                onMouseLeave={() =>
                                  setHoveredCodeBlock(null)
                                }
                              >
                                <CopyButton
                                  onClick={() =>
                                    handleCopyCode(
                                      String(children).replace(/\n$/, ""),
                                      index,
                                    )
                                  }
                                >
                                  <CopyOutlined style={{ color: "#fff" }} />
                                </CopyButton>
                                <SyntaxHighlighter
                                  language={match[1]}
                                  PreTag="div"
                                  customStyle={{
                                    display: "block",
                                    maxWidth: "100%",
                                  }}
                                  style={vscDarkPlus}
                                >
                                  {String(children).replace(/\n$/, "")}
                                </SyntaxHighlighter>
                              </CodeBlockContainer>
                            ) : (
                              <code className={className} {...props}>
                                {children}
                              </code>
                            );
                          },
                        }}
                      >
                        {message.text == ""
                          ? "Ohh，网络有问题，请稍后再试。"
                          : message.text}
                      </Markdown>
                      {message.sender === "assistant" && !message.error && (
                        <ButtonGroup>
                          <Tooltip title="点赞">
                            <FeedbackButton
                              size={"small"}
                              icon={
                                <LikeOutlined style={{ color: message.liked ? "#C01920" : iconColor }} />
                              }
                              disabled={
                                message.feedbackGiven && message.disliked
                              }
                              onClick={() => handleLike(message)}
                            />
                          </Tooltip>
                          <Tooltip title="不满意">
                            <FeedbackButton
                              size={"small"}
                              disabled={message.feedbackGiven && message.liked}
                              icon={(
                                <DislikeOutlined
                                  style={{ color: message.disliked ? "#C01920" : iconColor }}
                                />
                              )}
                              onClick={() => handleDislike(message, index)} // 在这里传递 index
                            />
                          </Tooltip>
                          <Tooltip title="复制">
                            <FeedbackButton
                              size={"small"}
                              icon={copyIcons[index] || <CopyOutlined />}
                              onClick={() =>
                                handleCopyCode(message.text, index)
                              }
                            />
                          </Tooltip>
                          <Tooltip title="重试">
                            <FeedbackButton
                              size={"small"}
                              icon={<RedoOutlined />}
                              onClick={() => handleRetry(message, index)} // 传递当前消息的 index
                            />
                          </Tooltip>
                        </ButtonGroup>
                      )}
                    </MessageCard>
                  </>
                </div>
              )}
              {message.sender === "user" && (
                <div
                  style={{
                    display: "flex",
                    alignItems: "flex-end",
                    flexDirection: "column-reverse",
                    gap: "10px",
                    width: "90%",
                  }}
                >
                  <>
                    <MessageCard
                      style={{
                        background: "#F6D8C8",
                        maxWidth: "90%",
                        marginRight: "10px",
                        color: textColor,
                      }}
                    >
                      {message.text.split("\n").map((line, index) => (
                        <React.Fragment key={index}>
                          {line}
                          <br />
                        </React.Fragment>
                      ))}
                    </MessageCard>
                    <div>
                      <span
                        style={{
                          marginLeft: "5px",
                          fontWeight: "bolder",
                          marginRight: "5px",
                        }}
                      >
                        {userName ?? "用户"}
                      </span>
                      <Avatar style={{ background: "#E35213" }}>
                        {userName?.[0] ?? "您"}
                      </Avatar>
                    </div>
                  </>
                </div>
              )}
            </ListItem>
            {message.docs && message.docs.length > 0 && (
              <>
                <Button
                  type="primary"
                  onClick={() => togglePanelExpansion(`panel-${index}`)}
                  style={{
                    marginTop: "10px",
                  }}
                >
                  {expandedPanel === `panel-${index}` ? (
                    <>
                      收起详细信息 <UpOutlined />
                    </>
                  ) : (
                    <>
                      展开详细信息 <DownOutlined />
                    </>
                  )}
                </Button>
                {expandedPanel === `panel-${index}` && (
                  <DocsContainer>
                    {message.docs.map((doc, docIndex) => {
                      const key = `${index}-${docIndex}`;
                      return (
                        <DocItem key={docIndex}>
                          <DocHeader>
                            <span>出处 {docIndex + 1}</span>
                            <Button
                              type="link"
                              onClick={() => toggleDocExpansion(index, docIndex)}
                            >
                              {expandedDocs[key] ? (
                                <>
                                  收起 <UpOutlined />
                                </>
                              ) : (
                                <>
                                  展开 <DownOutlined />
                                </>
                              )}
                            </Button>
                          </DocHeader>
                          {expandedDocs[key] && (
                            <DocContent>
                              {doc.image_base64 ? (
                                <img
                                  src={`data:image/jpeg;base64,${doc.image_base64}`}
                                  alt={`出处 ${docIndex + 1}`}
                                  style={{ maxWidth: "100%", marginBottom: "10px" }}
                                />
                              ) : (
                                <Markdown remarkPlugins={[remarkGfm]}>
                                  {doc.content_ltks || "无内容"}
                                </Markdown>
                              )}
                            </DocContent>
                          )}
                        </DocItem>
                      );
                    })}
                  </DocsContainer>
                )}
              </>
            )}
          </div>

        )}
      />
    </MessageContainer>
  );
};


// Styled Components
const MessageContainer = styled.div`
  width: 100%;
  flex: 1;
  padding: 16px;
  padding-bottom: 80px; /* 在底部留出空间，避免与输入框贴合 */
  border-radius: 4px;
  margin: 0 auto;
  &>li.ant-list-item{
    border:none !important;
  }
`;

const MessageCard = styled(Card)`
  & > .ant-card-body {
    padding: 12px !important;
    & > p {
      margin-block-end: 0px;
    }
  }
`;

const CodeBlockContainer = styled.div`
  background: #282c34; /* 设置背景颜色以匹配代码块样式 */
  border-radius: 5px;
  overflow-x: auto; /* 允许代码块水平滚动 */
  max-width: 100%; /* 最大宽度为父容器的 100% */
  word-break: break-word; /* 防止单词超出容器 */
`;

const CopyButton = styled(Button)`
  position: absolute;
  top: 0;
  left: 100%;
  transform: translate(-100%, 0);
  z-index: 1;
  color: black;
  background: transparent !important;
  border-radius: 0px;
  border: none !important;
  &:hover {
    background: transparent;
  }
`;

const ButtonGroup = styled.div`
  position: absolute;
  bottom: -30px;
  right: 5px;
  display: flex;
  gap: 8px;
`;

const FeedbackButton = styled(Button)`
  border-radius: 50% !important;
  border: none !important;
  display: flex;
  align-items: center;
  justify-content: center;
  background-color: rgba(249,251,248,0.5) !important; /* 设置按钮的背景颜色 */
  width: 40px; /* 设置按钮的宽度 */
  height: 40px; /* 设置按钮的高度 */
  padding: 0;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1); /* 给按钮添加轻微的阴影 */
  &:hover {
    background-color: #e0e0e0; /* 悬停时的背景颜色 */
  }
`;

const ListItem = styled(List.Item)`
  &>.ant-list-item{
  border:none
  }
`;

const DocsContainer = styled.div`
  margin-top: 5px;
`;

const DocItem = styled.div`
  border: 1px solid #e8e8e8;
  border-radius: 8px;
  margin-bottom: 5px;
  padding: 6px;
`;

const DocHeader = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
`;

const DocContent = styled.div`
  margin-top: 8px;
`;

export default MessageListContainer;
