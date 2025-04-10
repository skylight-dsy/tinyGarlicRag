import "katex/dist/katex.min.css";

import {
  CopyOutlined,
  DislikeOutlined,
  DownOutlined,
  FileAddOutlined,
  LikeOutlined,
  RedoOutlined,
  UpOutlined,
} from "@ant-design/icons";
import { Avatar, Button, Card, Image,List, Tag, Tooltip } from "antd";
import React, { useEffect, useState } from "react";
import Markdown from "react-markdown";
import { Prism as SyntaxHighlighter } from "react-syntax-highlighter";
import { vscDarkPlus } from "react-syntax-highlighter/dist/cjs/styles/prism";
import rehypeKatex from "rehype-katex";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";
import TinyGarlicIcon from "src/icons/tinyGarlicIcon";
import { Message } from "src/models/message";
import { useUserStore } from "src/store/userStore";
import styled from "styled-components";

interface MessageListContainerProps {
  messages: Message[];
  textColor: string;
  iconColor: string;
  assName: string;
  copyIcons: Record<number, React.ReactNode>;
  handleCopyCode: (code: string, index: number | undefined) => void;
  handleLike: (message: Message,index: number) => void;
  handleDislike: (message: Message, index: number) => void;
  setHoveredCodeBlock: (index: number | null) => void;
  handleRetry: (message: Message, index: number) => void;
  togglePanel: (key: string) => void;
  expanded: string | null;
  userName: string | null;
  handleAddAnswer: (message: Message, messageIndex: number) => void;
  messagesEndRef: React.RefObject<HTMLDivElement>; // 接收 ref
}

const MessageListContainer: React.FC<MessageListContainerProps> = ({
  messages,
  textColor,
  iconColor,
  copyIcons,
  handleCopyCode,
  handleLike,
  handleDislike, // 这里会传递 index
  handleRetry,
  assName,
  userName,
  handleAddAnswer,
  messagesEndRef,
}) => {
  const [expandedDocs, setExpandedDocs] = useState<Record<string, boolean>>({});
  const [expandedDocsState, setExpandedDocsState] = useState<Record<number, boolean>>({});
  const toggleDocItem = (docIndex: number) => {
    setExpandedDocsState((prevState) => ({
      ...prevState,
      [docIndex]: !prevState[docIndex], // 切换当前状态
    }));
  };

  useEffect(() => {
    if (messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: "smooth" });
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

  // 获取用户信息
  const { role } = useUserStore();

  const handleAnswerClick = (message: Message, index: number) => {
    // 调用父组件传递下来的 handleAddAnswer 函数
    handleAddAnswer(message, index);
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
                        position: "relative",
                      }}
                    >
                      {message.think && (
                        <div style={{ color: "gray", fontStyle: "italic", marginBottom: "10px" }}>
                          <Markdown remarkPlugins={[remarkGfm, remarkMath, rehypeKatex]}>
                            {message.think}
                          </Markdown>
                        </div>
                      )}
                      <Markdown
                        remarkPlugins={[remarkGfm, remarkMath,rehypeKatex]}
                        components={{
                          code({ children, className, node, ...props }) {
                            const match = /language-(\w+)/.exec(className || "");
                            return match ? (
                              <CodeBlockContainer>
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
                        {message.text === ""
                          ? "Ohh，网络有问题，请稍后再试。"
                          : message.text}
                      </Markdown>
                      {message.sender === "assistant" && !message.error && (
                        <ButtonGroup>
                          <Tooltip title="点赞">
                            <FeedbackButton
                              size={"small"}
                              icon={(
                                <LikeOutlined
                                  style={{
                                    color: message.disliked === 0 ? "#C01920" : iconColor,
                                  }}
                                /> 
                              )}
                              disabled={message.feedbackGiven && (message.disliked
                                 !== undefined && message.disliked !== 0)}
                              onClick={() => handleLike(message,index)}
                            />
                          </Tooltip>
                          <Tooltip title="不满意">
                            <FeedbackButton
                              size={"small"}
                              disabled={message.feedbackGiven && message.disliked === 0}
                              icon={(
                                <DislikeOutlined
                                  style={{
                                    color: (message.disliked !== undefined
                                       && message.disliked !== 0) ? "#C01920" : iconColor,
                                  }}
                                />
                              )}
                              onClick={() => handleDislike(message, index)}
                            />
                          </Tooltip>
                          <Tooltip title="复制">
                            <FeedbackButton
                              size={"small"}
                              icon={copyIcons[index] || <CopyOutlined />}
                              onClick={() => handleCopyCode(message.text, index)}
                            />
                          </Tooltip>
                          <Tooltip title="重试">
                            <FeedbackButton
                              size={"small"}
                              icon={<RedoOutlined />}
                              onClick={() => handleRetry(message, index)}
                            />
                          </Tooltip>
                          {/* 只有ADMIN或智能体管理员角色才显示添加答案按钮 */}
                          {(role === "ADMIN" || role === "LIBRARY_ADMIN") && (
                            <Tooltip title="添加答案">
                              <FeedbackButton
                                size={"small"}
                                icon={<FileAddOutlined />}
                                onClick={() => handleAnswerClick(message, index)}
                              />
                            </Tooltip>
                          )}
                        </ButtonGroup>
                      )}
                      {/* 显示相关图片 */}
                      {message.docs && message.docs.length > 0 && (
                        <>
                          {/* 提取图片和非图片文档 */}
                          {(() => {
                            const imageDocs = message.docs.filter(
                              (doc) => doc.image_base64,
                            );
                            const textDocs = message.docs.filter(
                              (doc) => !doc.image_base64,
                            );
                            return (
                              <>
                                {/* 显示相关图片 */}
                                {imageDocs.length > 0 && (
                                  <>
                                    <DocHeader style={{ marginTop: "10px", color: "#C01920" }}>
                                      相关图片
                                    </DocHeader>
                                    <div
                                      style={{
                                        display: "flex",
                                        gap: "10px",
                                        flexWrap: "wrap",
                                        marginTop: "10px",
                                      }}
                                    >
                                      <Image.PreviewGroup>
                                        {imageDocs.map((imageDoc, imageIndex) => (
                                          <Image
                                            key={imageIndex}
                                            src={`data:image/jpeg;base64,${imageDoc.image_base64}`}
                                            alt={`图片 ${imageIndex + 1}`}
                                            width={100}
                                            height={100}
                                            style={{
                                              objectFit: "cover",
                                              cursor: "pointer",
                                            }}
                                          />
                                        ))}
                                      </Image.PreviewGroup>
                                    </div>
                                  </>
                                )}

                                {/* 显示其他文档 */}
                                {textDocs.length > 0 && (
                                  <>
                                    <Button
                                      type="link"
                                      onClick={() => toggleDocExpansion(index, 0)}
                                      style={{
                                        marginTop: "10px",
                                        padding: 0,
                                        marginBottom: "15px", // 增加按钮下方的间距
                                      }}
                                    >
                                      {expandedDocs[index + "-0"] ? (
                                        <>收起详细信息 <UpOutlined /></>
                                      ) : (
                                        <>展开详细信息 <DownOutlined /></>
                                      )}
                                    </Button>
                                    {expandedDocs[index + "-0"] && (
                                      <DocsContainer>
                                        {textDocs.map((doc, docIndex) => (
                                          <DocItem key={docIndex} style={{ marginBottom: "20px" }}> {/* 增加文档项之间的间距 */}
                                            {/* 文档标题，点击切换折叠状态 */}
                                            <DocHeader
                                              onClick={() => toggleDocItem(docIndex)}
                                              style={{
                                                cursor: "pointer",
                                                padding: "10px", // 给标题增加内边距，显得更大气
                                                fontWeight: "bold", // 文档标题加粗
                                                backgroundColor: "#f5f5f5", // 增加背景色
                                                borderRadius: "5px", // 圆角
                                              }}
                                            >
                                              <span>
                                                {doc.chunk_name ? (
                                                  <>
                                                    <span>{doc.chunk_name}</span>
                                                    <Tag color="green" style={{ marginLeft: "10px" }}>
                                                      {doc.docName}
                                                    </Tag>
                                                  </>
                                                ) : (
                                                  <span>{doc.docName}</span>
                                                )}

                                                {/* 确保 kb_name 始终显示 */}
                                                <Tag color="blue" style={{ marginLeft: "10px" }}>
                                                  {doc.kb_name}
                                                </Tag>
                                              </span>

                                              {expandedDocsState[docIndex] ? (
                                                <UpOutlined style={{ marginLeft: 8 }} />
                                              ) : (
                                                <DownOutlined style={{ marginLeft: 8 }} />
                                              )}
                                            </DocHeader>
                                            {/* 根据状态决定是否显示内容 */}
                                            {expandedDocsState[docIndex] && (
                                              <DocContent
                                                style={{
                                                  marginTop: "10px", // 内容与标题之间的间距
                                                  padding: "10px", // 增加内边距
                                                  backgroundColor: "#f9f9f9", // 内容区域背景色
                                                  borderRadius: "5px", // 圆角
                                                  border: "1px solid #ddd", // 添加边框
                                                }}
                                              >
                                                <Markdown remarkPlugins={[remarkGfm]}>
                                                  {doc.content_ltks?.includes("text content")
                                                    ? doc.content_ltks.slice(14)
                                                    : doc.content_ltks || "无内容"}
                                                </Markdown>
                                              </DocContent>
                                            )}
                                          </DocItem>
                                        ))}
                                      </DocsContainer>
                                    )}
                                  </>
                                )}

                              </>
                            );
                          })()}
                        </>
                      )}
                    </MessageCard>
                  </>
                </div>
              )}
              {/* 用户消息 */}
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
                      {message.text.split("\n").map((line, index,lines) => (
                        <React.Fragment key={index}>
                          {line}
                          {index < lines.length - 1 && <br />}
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
            <div ref={messagesEndRef} />
          </div>
        )}
      />
    </MessageContainer>
  );
};

// Styled Components
const MessageContainer = styled.div`
  flex-grow: 1; /* 确保消息区域占据剩余空间 */
  padding-bottom: 100px;
  width:95%;
  max-width:800px;
  margin: 0 auto;
  background: ${({ theme }) => (theme.dark ? "#333" : "transparent")};
  color: ${({ theme }) => (theme.dark ? "#fff" : "#000")};

  /* 隐藏内部滚动条 */
  ::-webkit-scrollbar {
    display: none; /* Chrome, Safari 和其他 Webkit 浏览器 */
  }
  scrollbar-width: none; /* Firefox */
  transition: height 0.5s ease;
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
  background-color: rgba(249, 251, 248, 0.5) !important; /* 设置按钮的背景颜色 */
  width: 40px; /* 设置按钮的宽度 */
  height: 40px; /* 设置按钮的高度 */
  padding: 0;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1); /* 给按钮添加轻微的阴影 */
  &:hover {
    background-color: #e0e0e0; /* 悬停时的背景颜色 */
  }
`;

const ListItem = styled(List.Item)`
  & > .ant-list-item {
    border: none;
  }
`;

const DocHeader = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
`;

const DocsContainer = styled.div`
  margin-top: 12px;
  padding: 8px;
  border-top: 1px solid #f0f0f0;
  background: #fafafa; /* 调整背景颜色 */
`;

const DocItem = styled.div`
  margin-bottom: 10px;
`;

const DocContent = styled.div`
  margin-top: 8px;
  color: #444; /* 文本颜色 */
`;

export default MessageListContainer;
