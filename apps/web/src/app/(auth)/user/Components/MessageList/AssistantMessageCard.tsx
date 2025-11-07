import { DownOutlined, UpOutlined } from "@ant-design/icons";
import { Avatar, Button, Card, Image, Tag, Tooltip } from "antd";
import React from "react";
import Markdown from "react-markdown";
import rehypeKatex from "rehype-katex";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";
import { DEFAULT_BACKGROUND_COLOR, DEFAULT_PRIMARY_COLOR } from "src/app/clientLayout";
import TinyGarlicIcon from "src/icons/tinyGarlicIcon";
import { Message } from "src/models/message";
import styled from "styled-components";

import { CopyIcon, DislikeIcon, LikeIcon, RetryIcon } from "../Icons";
import { MarkdownFc } from "../Markdown";
import ReportFileCard from "./Components/ReportFileCard";

interface AssistantMessageCardProps {
  message: Message;
  index: number;
  textColor: string;
  copyIcons: Record<number, React.ReactNode>;
  handleCopyCode: (code: string, index: number | undefined) => void;
  handleLike: (message: Message, index: number) => void;
  handleDislike: (message: Message, index: number) => void;
  handleRetry: (message: Message, index: number) => void;
  expandedStates: Record<number, boolean>;
  toggleExpand: (index: number) => void;
  expandedDocs: Record<string, boolean>;
  expandedDocsState: Record<number, boolean>;
  toggleDocExpansion: (messageIndex: number, docIndex: number) => void;
  toggleDocItem: (docIndex: number) => void;
  isReportFile: boolean; // 是否是报告文件
  setFullReportVisible: React.Dispatch<React.SetStateAction<boolean>>;
  handleShowFullReport: (title: string, messageId: number) => void;
  setReportTitle: React.Dispatch<React.SetStateAction<string>>;
}

const AssistantMessageCard: React.FC<AssistantMessageCardProps> = ({
  message,
  index,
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
  isReportFile,
  setFullReportVisible,
  handleShowFullReport,
  setReportTitle,
}) => {
  // 如果是报告文件，单独渲染
  if (isReportFile) {
    // 假设 message.text 是报告标题，message.createTime 是 ISO 字符串
    const title = message.text || "基于大纲生成文档";
    setReportTitle(title);
    return (
      <div style={{ display: "flex", alignItems: "flex-start", minWidth: "90%" }}>
        <Avatar
          style={{
            marginRight: "10px",
            background: "transparent",
          }}
          icon={<TinyGarlicIcon />}
        />
        <ReportFileCard
          title={title}
          onClick={() => message.id !== undefined && handleShowFullReport(title, message.id - 1)}
        />
      </div>
    );
  }

  // 普通消息卡片
  const imageDocs = message.docs?.filter((doc) => doc.image_base64) || [];
  const textDocs = message.docs?.filter((doc) => !doc.image_base64) || [];

  return (
    <div
      style={{
        display: "flex",
        alignItems: "flex-start",
        flexDirection: "column",
        gap: "10px",
        minWidth: "90%",
      }}
    >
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
          top: "-40px",
          left: "35px",
        }}
      >
        {message.think && (
          <ThinkContainer>
            <ThinkButton onClick={() => toggleExpand(index)}>
              {message.thinkTime
                ? `⏳ 已深度思考（用时 ${message.thinkTime} 秒）`
                : "思考中"}
              {expandedStates[index] ? (
                <UpOutlined style={{ marginLeft: 5 }} />
              ) : (
                <DownOutlined style={{ marginLeft: 5 }} />
              )}
            </ThinkButton>
            {expandedStates[index] && (
              <ThinkContent>
                <Markdown
                  remarkPlugins={[remarkGfm, remarkMath]}
                  rehypePlugins={[rehypeKatex]}
                  components={{
                    p: (pProps) => (
                      <p {...pProps} style={{ wordBreak: "break-word", overflowWrap: "break-word" }} />
                    ),
                    code: (codeProps) => {
                      const { className, children, ...rest } = codeProps;
                      // 判断是否是代码块（有language-xxx类名）
                      const isCodeBlock = className?.includes("language-");

                      if (isCodeBlock) {
                        return (
                          <code
                            {...rest}
                            className={className}
                            style={{
                              wordBreak: "break-word",
                              overflowWrap: "break-word",
                              display: "block",
                              whiteSpace: "pre-wrap",
                              textWrap:"wrap",
                            }}
                          >
                            {children}
                          </code>
                        );
                      }

                      // 行内代码
                      return (
                        <code
                          {...rest}
                          style={{
                            wordBreak: "break-word",
                            overflowWrap: "break-word",
                            textWrap:"wrap",
                            padding: "2px 4px",
                            borderRadius: "3px",
                            fontFamily: "Consolas, Monaco, 'Andale Mono', 'Ubuntu Mono', monospace",
                          }}
                        >
                          {children}
                        </code>
                      );
                    },
                    li: (liProps) => (
                      <li {...liProps} style={{ wordBreak: "break-word", overflowWrap: "break-word" }} />
                    ),
                    blockquote: (blockquoteProps) => (
                      <blockquote
                        {...blockquoteProps}
                        style={{ wordBreak: "break-word", overflowWrap: "break-word" }}
                      />
                    ),
                    table: (tableProps) => (
                      <table
                        {...tableProps}
                        style={{ wordBreak: "break-word", overflowWrap: "break-word" }}
                      />
                    ),
                    td: (tdProps) => (
                      <td {...tdProps} style={{ wordBreak: "break-word", overflowWrap: "break-word" }} />
                    ),
                    th: (thProps) => (
                      <th {...thProps} style={{ wordBreak: "break-word", overflowWrap: "break-word" }} />
                    ),
                  }}
                >
                  {message.think}
                </Markdown>
              </ThinkContent>
            )}
          </ThinkContainer>
        )}

        <MarkdownFc
          content={message.text}
          fontSize={window.innerWidth > 1535 ? 16 : 14}
        />

        {message.sender === "assistant" && !message.error && message.isEnd && (
          <ButtonGroup>
            <Tooltip title="点赞">
              <FeedbackButton
                size={"small"}
                icon={
                  message.disliked === 0 ? (
                    <LikeIcon color={DEFAULT_PRIMARY_COLOR} filled={true} />
                  ) : (
                    <LikeIcon color={"#909090"} filled={false} />
                  )
                }
                disabled={
                  message.feedbackGiven &&
                  message.disliked !== undefined &&
                  message.disliked !== 0
                }
                onClick={() => handleLike(message, index)}
              />
            </Tooltip>
            <Tooltip title="不满意">
              <FeedbackButton
                size={"small"}
                disabled={message.feedbackGiven && message.disliked === 0}
                icon={
                  message.disliked !== undefined && message.disliked !== 0 ? (
                    <DislikeIcon color={DEFAULT_PRIMARY_COLOR} filled={true} />
                  ) : (
                    <DislikeIcon color={"#909090"} filled={false} />
                  )
                }
                onClick={() => handleDislike(message, index)}
              />
            </Tooltip>
            <Tooltip title="复制">
              <FeedbackButton
                size={"small"}
                icon={copyIcons[index] || <CopyIcon color={"#909090"} />}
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
          </ButtonGroup>
        )}

        {/* 相关图片 */}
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
                    key={(imageDoc.image_base64 ?? "").slice(0, 15)}
                    src={`data:image/jpeg;base64,${imageDoc.image_base64}`}
                    alt={`图片 ${imageIndex + 1}`}
                    width={100}
                    height={100}
                    style={{
                      objectFit: "cover",
                      cursor: "pointer",
                      borderRadius: "10px",
                    }}
                  />
                ))}
              </Image.PreviewGroup>
            </div>
          </>
        )}

        {/* 相关文档 */}
        {textDocs.length > 0 && (
          <>
            <Button
              type="default"
              onClick={() => toggleDocExpansion(index, 0)}
              style={{
                marginTop: "10px",
                marginBottom: "15px",
                width: "100%",
                textAlign: "center",
                backgroundColor: DEFAULT_BACKGROUND_COLOR,
                color: DEFAULT_PRIMARY_COLOR,
                borderRadius: "10px",
                border: "none",
                fontWeight: "bold",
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
                  <DocItem key={docIndex} style={{ marginBottom: "20px" }}>
                    <DocHeader
                      onClick={() => toggleDocItem(docIndex)}
                      style={{
                        cursor: "pointer",
                        padding: "10px",
                        fontWeight: "bold",
                        backgroundColor: "#f5f5f5",
                        borderRadius: "5px",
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
                        <UpOutlined style={{ marginRight: 8 }} />
                      ) : (
                        <DownOutlined style={{ marginRight: 8 }} />
                      )}
                    </DocHeader>
                    {expandedDocsState[docIndex] && (
                      <DocContent
                        style={{
                          marginTop: "10px",
                          padding: "10px",
                          backgroundColor: "#f9f9f9",
                          borderRadius: "5px",
                          border: "1px solid #ddd",
                        }}
                      >
                        <MarkdownFc
                          content={
                            doc.content_ltks?.includes("text content")
                              ? doc.content_ltks.slice(14)
                              : doc.content_ltks || "无内容"
                          }
                          fontSize={window.innerWidth > 1535 ? 16 : 14}
                        />
                      </DocContent>
                    )}
                  </DocItem>
                ))}
              </DocsContainer>
            )}
          </>
        )}
      </MessageCard>
    </div>
  );
};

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

const ThinkContainer = styled.div`
  color: gray;
  font-size: 14px;
  margin-bottom: 10px;
  border-left: solid 1px #D9D9D9;
  padding-left: 10px;
  position: relative;
  line-height: 1.8;
  @media (max-width: 1535px) {
    font-size: 12px;
  }
  ol, ul {
    padding-left: 12px;
  }
`;

const ThinkContent = styled.div`
  word-break: break-word;
  overflow-wrap: break-word;
`;

const ThinkButton = styled.div`
  color: #6B7280;
  font-size: 10px;
  padding: 4px 8px;
  border-radius: 8px;
  display: flex;
  align-items: center;
  box-shadow: 0 1px 3px #D9D9D9;
  cursor: pointer;
  user-select: none;
  background: #F3F4F6;
  width: -moz-fit-content;
  width: fit-content;
  cursor: pointer;
  &:hover { background: #E5E7EB; }
`;

const ButtonGroup = styled.div`
  position: absolute;
  bottom: -30px;
  left: 5px;
  display: flex;
  gap: 8px;
`;

const FeedbackButton = styled(Button)`
  & {
    border-radius: 50%;
    border: none !important;
    background-color: transparent  !important;
    box-shadow: none;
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
  color: #444;
`;

export default AssistantMessageCard;
