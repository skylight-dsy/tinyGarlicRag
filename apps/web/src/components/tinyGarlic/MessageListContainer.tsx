import {
  CopyOutlined,
  DislikeOutlined,
  DownOutlined,
  LikeOutlined,
  RedoOutlined,
  UpOutlined,
} from "@ant-design/icons";
import { Avatar, Button, Card, List, Modal, Tooltip } from "antd";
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
  handleRetry,
  assName,
  userName,
}) => {
  // 管理单个出处的展开状态
  const [expandedDocs, setExpandedDocs] = useState<Record<string, boolean>>({});

  const [expandedDocsState, setExpandedDocsState] = useState<Record<number, boolean>>({});
  const toggleDocItem = (docIndex: number) => {
    setExpandedDocsState((prevState) => ({
      ...prevState,
      [docIndex]: !prevState[docIndex], // 切换当前状态
    }));
  };
  // 切换单个出处展开状态
  const toggleDocExpansion = (messageIndex: number, docIndex: number) => {
    const key = `${messageIndex}-${docIndex}`;
    setExpandedDocs((prev) => ({
      ...prev,
      [key]: !prev[key],
    }));
  };

  const [previewImage, setPreviewImage] = useState<string | null>(null);

  const showImageModal = (src: string) => {
    setPreviewImage(src);
  };

  const closeImageModal = () => {
    setPreviewImage(null);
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
                      <Markdown
                        remarkPlugins={[remarkGfm]}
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
                                    color: message.liked ? "#C01920" : iconColor,
                                  }}
                                />
                              )}
                              disabled={message.feedbackGiven && message.disliked}
                              onClick={() => handleLike(message)}
                            />
                          </Tooltip>
                          <Tooltip title="不满意">
                            <FeedbackButton
                              size={"small"}
                              disabled={message.feedbackGiven && message.liked}
                              icon={(
                                <DislikeOutlined
                                  style={{
                                    color: message.disliked ? "#C01920" : iconColor,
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
                        </ButtonGroup>
                      )}
                      {/* 新增详细信息部分 */}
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
                                    <DocHeader style={{
                                      marginTop:"10px",
                                      color:"#C01920",
                                    }}
                                    >相关图片</DocHeader>
                                    <div
                                      style={{
                                        display: "flex",
                                        gap: "10px",
                                        flexWrap: "wrap",
                                        marginTop: "10px",
                                      }}
                                    >
                                      {imageDocs.map((imageDoc, imageIndex) => (
                                        <img
                                          key={imageIndex}
                                          src={`data:image/jpeg;base64,${imageDoc.image_base64}`}
                                          alt={`图片 ${imageIndex + 1}`}
                                          style={{
                                            width: "100px",
                                            height: "100px",
                                            objectFit: "cover",
                                            cursor: "pointer",
                                          }}
                                          onClick={() =>
                                            showImageModal(
                                              `data:image/jpeg;base64,${imageDoc.image_base64}`,
                                            )
                                          }
                                        />
                                      ))}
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
                                      }}
                                    >
                                      {expandedDocs[index + "-0"] ? (
                                        <>
                                          收起详细信息 <UpOutlined />
                                        </>
                                      ) : (
                                        <>
                                          展开详细信息 <DownOutlined />
                                        </>
                                      )}
                                    </Button>
                                    {expandedDocs[index + "-0"] && (
                                      <DocsContainer>
                                        {textDocs.map((doc, docIndex) => (
                                          <DocItem key={docIndex}>
                                            {/* 文档标题，点击切换折叠状态 */}
                                            <DocHeader
                                              onClick={() =>
                                                toggleDocItem(docIndex)}
                                              style={{ cursor: "pointer" }}
                                            >
                                              <span>{doc.docName}</span>
                                              {expandedDocsState[docIndex] ? (
                                                <UpOutlined style={{ marginLeft: 8 }} />
                                              ) : (
                                                <DownOutlined style={{ marginLeft: 8 }} />
                                              )}
                                            </DocHeader>
                                            {/* 根据状态决定是否显示内容 */}
                                            {expandedDocsState[docIndex] && (
                                              <DocContent>
                                                <Markdown remarkPlugins={[remarkGfm]}>
                                                  {doc.content_ltks?.includes("text content") ?
                                                    doc.content_ltks.slice(14) : doc.content_ltks || "无内容"}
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

              {previewImage && (
                <Modal
                  visible={!!previewImage}
                  footer={null}
                  onCancel={closeImageModal}
                  centered
                >
                  <img
                    src={previewImage}
                    alt="大图"
                    style={{ maxWidth: "100%", maxHeight: "80vh" }}
                  />
                </Modal>
              )}
            </ListItem>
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

const ImageWrapper = styled.img`
  width: 100px;
  height: 100px;
  object-fit: cover;
  cursor: pointer;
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
