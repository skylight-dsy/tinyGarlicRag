import "katex/dist/katex.min.css";

import {
  CopyOutlined,
  DislikeOutlined,
  DownOutlined,
  LikeOutlined,
  RedoOutlined,
  UpOutlined,
} from "@ant-design/icons";
import { Avatar, Button, Card, Image,Input,List, Tag, Tooltip } from "antd";
import type { TextAreaRef } from "antd/es/input/TextArea";
import React, { useEffect, useRef, useState } from "react";
import Markdown from "react-markdown";
import { Prism as SyntaxHighlighter } from "react-syntax-highlighter";
import { vscDarkPlus } from "react-syntax-highlighter/dist/cjs/styles/prism";
import rehypeKatex from "rehype-katex";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";
import { DEFAULT_BACKGROUND_COLOR,DEFAULT_PRIMARY_COLOR,ICON_COLOR,ICON_COLOR_HOVER } from "src/app/clientLayout";
import TinyGarlicIcon from "src/icons/tinyGarlicIcon";
import { Message } from "src/models/message";
import styled from "styled-components";

import { CopyIcon, DislikeIcon, EditIcon, LikeIcon, RetryIcon } from "./Icons";
interface MessageListContainerProps {
  isSending: boolean;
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
  handleEdit: (index: number, isEditing: boolean) => void;
  handleSendEdited: (text: string) => void;
}

const { TextArea } = Input;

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
  messagesEndRef,
  handleEdit,
  handleSendEdited,
  isSending,
}) => {
  // 当前编辑框index
  const [editIndex, setEditIndex] = useState<number | null>();
  // 编辑框Refs
  const textAreaRefs = useRef<Record<number, TextAreaRef | null>>({});
  const [expandedStates, setExpandedStates] = useState<Record<number, boolean>>(
    {},
  );
  const [hoveredMessageIndex, setHoveredMessageIndex] = useState<number | null>(null); // 跟踪悬停的消息索引
  // 自动聚焦
  useEffect(() => {
    if (editIndex) {
      textAreaRefs.current[editIndex]?.focus();
      textAreaRefs.current[editIndex]?.resizableTextArea?.textArea.setSelectionRange(-1, -1);
    }
  }, [editIndex]);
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

  // 监听 messages 变化，确保默认展开
  useEffect(() => {
    const initialStates: Record<number, boolean> = {};
    messages.forEach((_, index) => {
      initialStates[index] = true; // 默认展开
    });
    setExpandedStates(initialStates);
  }, [messages]); // 监听 messages 变化
  
  const toggleExpand = (index: number) => {
    setExpandedStates((prev) => ({
      ...prev,
      [index]: prev[index] !== undefined ? !prev[index] : false, // 避免 undefined
    }));
  };

  return (
    <MessageContainer>
      <List
        locale={{ emptyText: " " }}
        dataSource={messages}
        renderItem={(message: Message, index: number) => (
          <div
            key={message.text}
            onMouseEnter={() => setHoveredMessageIndex(index)} // 当鼠标悬停时设置索引
            onMouseLeave={() => setHoveredMessageIndex(null)} // 当鼠标离开时重置索引
          >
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
                    </div>
                    <MessageCard
                      style={{
                        color: textColor,
                        maxWidth: "90%",
                        position: "relative",
                        top: "-30px",
                        left: "35px",
                      }}
                    >
                      
                      {message.think && (
                        <div
                          style={{
                            color: "gray",
                            fontSize: "14px",
                            marginBottom: "10px",
                            borderLeft: "solid 1px gray",
                            paddingLeft: "10px",
                            position: "relative",
                          }}
                        >
                          {/* 折叠/展开控制按钮 */}
                          <div
                            style={{
                              color: "#6B7280",
                              fontSize: "10px",
                              padding: "4px 8px",
                              borderRadius: "8px",
                              display: "flex",
                              alignItems: "center",
                              boxShadow: "0 1px 3px rgba(0,0,0,0.1)",
                              cursor: "pointer",
                              userSelect: "none",
                              background: "#F3F4F6",
                              width: "fit-content",
                            }}
                            onClick={() => toggleExpand(index)}
                          >
                            {message.thinkTime
                              ? `⏳ 已深度思考（用时 ${message.thinkTime} 秒）`
                              : "思考中"}
                            {expandedStates[index] ? (
                              <UpOutlined style={{ marginLeft: 5 }} />
                            ) : (
                              <DownOutlined style={{ marginLeft: 5 }} />
                            )}
                          </div>

                          {/* 折叠/展开 think 内容 */}
                          {expandedStates[index] && (
                            <Markdown
                              remarkPlugins={[
                                remarkGfm,
                                remarkMath,
                                rehypeKatex,
                              ]}
                            >
                              {message.think}
                            </Markdown>
                          )}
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
                        {message.text}
                      </Markdown>
                      {message.sender === "assistant" && !message.error && message.isEnd && (
                        <ButtonGroup>
                          <Tooltip title="点赞">
                            <FeedbackButton
                              size={"small"}
                              icon={
                                message.disliked === 0 ? (
                                  <LikeIcon color={DEFAULT_PRIMARY_COLOR} filled={true} /> // 实心点赞
                                ) : (
                                  <LikeIcon color={ "#909090"} filled={false} />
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
                                (message.disliked !== undefined
                                  && message.disliked !== 0) ? (
                                    <DislikeIcon color={DEFAULT_PRIMARY_COLOR} filled={true} /> // 实心点踩
                                  ) : (
                                    <DislikeIcon color={ "#909090"} filled={false} />
                                  )
                              )}
                              onClick={() => handleDislike(message, index)}
                            />
                          </Tooltip>
                          <Tooltip title="复制">
                            <FeedbackButton
                              size={"small"}
                              icon={copyIcons[index] || <CopyIcon color={ "#909090"} />}
                              onClick={() => handleCopyCode(message.text, index)}
                            />
                          </Tooltip>
                          <Tooltip title="重试">
                            <FeedbackButton
                              size={"small"}
                              icon={<RetryIcon color={"#909090"} />}
                              onClick={() => handleRetry(message, index)}
                            />
                          </Tooltip>
                          {/* 只有ADMIN或智能体管理员角色才显示添加答案按钮
                          {(role === "ADMIN" || role === "LIBRARY_ADMIN") && (
                            <Tooltip title="添加答案">
                              <FeedbackButton
                                size={"small"}
                                icon={<FileAddOutlined />}
                                onClick={() => handleAnswerClick(message, index)}
                              />
                            </Tooltip>
                          )} */}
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
                                    <DocHeader style={{ marginTop: "10px", color: DEFAULT_PRIMARY_COLOR }}>
                                      参考图片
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
                                              borderRadius: "10px", // 添加圆角样式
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
                                      type="default"
                                      onClick={() => toggleDocExpansion(index, 0)}
                                      style={{
                                        marginTop: "10px",
                                        marginBottom: "15px",
                                        width: "100%", // 宽度与 MessageCard 一致
                                        textAlign: "center", // 文字居中
                                        backgroundColor: DEFAULT_BACKGROUND_COLOR, // 浅蓝背景
                                        color: DEFAULT_PRIMARY_COLOR, // 蓝色文字
                                        borderRadius: "10px", // 圆角
                                        border: "none", // 无边框
                                        fontWeight: "bold", // 加粗文字
                                      }}
                                    >
                                      {expandedDocs[index + "-0"] ? (
                                        <>
                                          查看详细信息 <UpOutlined />
                                        </>
                                      ) : (
                                        <>
                                          查看详细信息 <DownOutlined />
                                        </>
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
                                                    <Tag style={{ marginLeft: "10px" }}>
                                                      {doc.docName}
                                                    </Tag>
                                                  </>
                                                ) : (
                                                  <span>{doc.docName}</span>
                                                )}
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
                <>
                  {message.isEditing ? (
                    <EditArea>
                      <StyledTextArea
                        autoSize={{ minRows: 3, maxRows: 10 }}
                        defaultValue={message.text}
                        ref={(el) => { textAreaRefs.current[index] = el; }}
                      />
                      <div
                        style={{
                          display: "flex",
                          gap: "10px",

                        }}
                      >
                        <CancelButton
                          type="default"
                          onClick={() => {
                            handleEdit(index, false);
                            setEditIndex(null);
                          }}
                        >
                          取消
                        </CancelButton>
                        <SendButton
                          type="primary"
                          disabled={isSending}
                          onClick={() => {
                            handleSendEdited(textAreaRefs.current[index]!.resizableTextArea!.textArea.value);
                            handleEdit(index, false);
                          }}
                        >
                          发送
                        </SendButton>
                      </div>
                    </EditArea>
                  ) : (
                    <div
                      style={{
                        display: "flex",
                        alignItems: "flex-end",
                        flexDirection: "column-reverse",
                        gap: "10px",
                        width: "90%",
                        wordBreak: "break-word",
                      }}
                    >
                      <>
                        <UserMessageCard
                          style={{
                            maxWidth: "90%",
                            marginRight: "10px",
                            color: textColor,
                            fontSize: "16px",
                          }}
                        >
                          {hoveredMessageIndex === index && ( // 判断是否悬停
                            <UserButtonGroup>
                              <Tooltip>
                                <FeedbackButton
                                  size={"small"}
                                  icon={copyIcons[index] || <CopyIcon color={"rgba(89, 89, 89, 1)"} />}
                                  onClick={() => handleCopyCode(message.text, index)}
                                />
                              </Tooltip>
                              <Tooltip>
                                <FeedbackButton
                                  size={"small"}
                                  icon={<EditIcon color={"rgba(89, 89, 89, 1)"} />}
                                  onClick={() => {
                                    handleEdit(index, true);
                                    setEditIndex(index);
                                  }}
                                />
                              </Tooltip>
                            </UserButtonGroup>
                          )}
                          {message.text.split("\n").map((line, index, lines) => (
                            <React.Fragment key={index}>
                              {line}
                              {index < lines.length - 1 && <br />}
                            </React.Fragment>
                          ))}
                        </UserMessageCard>
                        <></>
                        <div></div>
                      </>
                    </div>
                  )}
                </>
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
  border:none !important;
  & > .ant-card-body {
    padding-top: 0px !important;
    padding-left: 0px !important;
    padding-right: 0px !important;
    padding-bottom: 8px !important;
    & > p {
      margin-block-end: 0px;
    }
  }
`;

const UserMessageCard = styled(Card)`
  background: ${DEFAULT_BACKGROUND_COLOR} !important;
  box-shadow: none !important; /* 移除阴影 */
  border: none !important; /* 去除边框 */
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
  left: 5px;
  display: flex;
  gap: 8px;
`;

const UserButtonGroup = styled.div`
  display: flex;
  position: absolute;
  right: calc(100% + 18px);
  top: 12px;
  gap: 12px;
`;

const FeedbackButton = styled(Button)`
  & {
    border-radius: 50%;
    border: none !important;
    background-color: transparent  !important;
    box-shadow: none;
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
`;

const DocItem = styled.div`
  margin-bottom: 10px;
`;

const DocContent = styled.div`
  margin-top: 8px;
  color: #444; /* 文本颜色 */
`;

const EditArea = styled.div`
  width: 93%;
  display: flex;
  flex-wrap: wrap;
  flex-direction: row-reverse;
  gap: 10px;
`;

const StyledTextArea = styled(TextArea)`
  &&& {
    &:focus {
      box-shadow: inset 0 0 0 2px #4d6bfe;
    }
    border: none;
    box-shadow:  "#e5e5e5";
    padding-top: 10px;
    padding-left: 15px;
    border-radius: 14px;
    font-size: 16px;
    transition: box-shadow 0.2s cubic-bezier(.4,0,.2,1);
  }
`;

const CancelButton = styled(Button)`
  &&& {
    color: black;
    border-radius: 14px;
    background-color:  "#ededed";
    border: none;
    &&:hover {
      color: black;
      background-color: "#f5f5f5"
    }
  }
`;

const SendButton = styled(Button)`
  &&& {
    background-color: #4d6bfe;
    border: none;
    border-radius: 14px;
    padding: 8px 16px;
    &&:hover {
      background-color: #2563eb;
    }
  }
  &&&:disabled {
    background-color: #afbcfe;
    color: #fff;
    &&:hover {
      background-color: #9db9f6;
    }
  }
`;


export default MessageListContainer;
