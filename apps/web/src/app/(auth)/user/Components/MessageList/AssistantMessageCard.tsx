import { CheckOutlined, DownOutlined, EyeOutlined, FileTextOutlined, UpOutlined } from "@ant-design/icons";
import { Avatar, Button, Card, Image, Spin, Tag, Tooltip } from "antd";
import React, { useEffect, useState } from "react";
import Markdown from "react-markdown";
import rehypeKatex from "rehype-katex";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";
import { DEFAULT_BACKGROUND_COLOR, DEFAULT_PRIMARY_COLOR } from "src/app/clientLayout";
import TinyGarlicIcon from "src/icons/tinyGarlicIcon";
import type { DocItem as DocItemType, FileNameWithUrl } from "src/models/message";
import { Message } from "src/models/message";
import { fetchImageUrl } from "src/utils/fetchUrls";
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
  isReportFile: boolean;
  setFullReportVisible: React.Dispatch<React.SetStateAction<boolean>>;
  handleShowFullReport: (title: string, messageId: number) => void;
  setReportTitle: React.Dispatch<React.SetStateAction<string>>;
  sourceFiles?: FileNameWithUrl[];
  onPreviewFile?: (file: { fileName: string; fileSize?: number; fileType?: string }) => void;
}

// 单个图片组件：支持从 img_id 加载图片
interface DocImageProps {
  doc: DocItemType;
  imageIndex: number;
  messageIndex: number;
}

const DocImage: React.FC<DocImageProps> = ({ doc, imageIndex, messageIndex }) => {
  const [imageSrc, setImageSrc] = useState<string | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<boolean>(false);

  useEffect(() => {
    let isMounted = true;
    let objectUrl: string | null = null;

    const loadImage = async () => {
      // 优先使用已有的 image_base64
      if (doc.image_base64 && doc.image_base64.trim() !== "") {
        if (isMounted) {
          setImageSrc(`data:image/jpeg;base64,${doc.image_base64}`);
        }
        return;
      }

      // 如果有 img_id，则调用 API 获取图片
      if (doc.img_id) {
        if (isMounted) {
          setLoading(true);
          setError(false);
        }
        try {
          const response = await fetch(`${fetchImageUrl}?imgId=${encodeURIComponent(doc.img_id)}`);
          if (!response.ok) {
            throw new Error(`HTTP ${response.status}`);
          }
          const blob = await response.blob();
          objectUrl = URL.createObjectURL(blob);
          if (isMounted) {
            setImageSrc(objectUrl);
          }
        } catch (err) {
          console.error("加载图片失败:", err);
          if (isMounted) {
            setError(true);
          }
        } finally {
          if (isMounted) {
            setLoading(false);
          }
        }
      }
    };

    loadImage();

    // 清理函数
    return () => {
      isMounted = false;
      if (objectUrl) {
        URL.revokeObjectURL(objectUrl);
      }
    };
  }, [doc.image_base64, doc.img_id]);

  if (loading) {
    return (
      <ImagePlaceholder>
        <Spin size="small" />
      </ImagePlaceholder>
    );
  }

  if (error || !imageSrc) {
    return (
      <ImagePlaceholder>
        <span style={{ color: "#999", fontSize: "12px" }}>加载失败</span>
      </ImagePlaceholder>
    );
  }

  return (
    <Image
      key={`img-${messageIndex}-${imageIndex}`}
      src={imageSrc}
      alt={`图片 ${imageIndex + 1}`}
      width={100}
      height={100}
      style={{
        objectFit: "cover",
        cursor: "pointer",
        borderRadius: "10px",
      }}
    />
  );
};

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
  setFullReportVisible: _setFullReportVisible,
  handleShowFullReport,
  setReportTitle,
  sourceFiles,
  onPreviewFile,
}) => {
  const [copied, setCopied] = useState(false);

  const tooltipProps = {
    color: "rgba(234, 239, 243, 0.95)",
    overlayInnerStyle: { color: "#1f1f1f" },
  };

  // 如果是报告文件，单独渲染
  if (isReportFile) {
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

  // 图片引用：有 image_base64 或 img_id 的文档
  const imageDocs = message.docs?.filter((doc) =>
    (doc.image_base64 && doc.image_base64.trim() !== "") || doc.img_id,
  ) || [];

  // 文字引用：有实际的 content_ltks 内容（非空字符串）
  const textDocs = message.docs?.filter((doc) =>
    doc.content_ltks && doc.content_ltks.trim() !== "",
  ) || [];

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
                              textWrap: "wrap",
                            }}
                          >
                            {children}
                          </code>
                        );
                      }

                      return (
                        <code
                          {...rest}
                          style={{
                            wordBreak: "break-word",
                            overflowWrap: "break-word",
                            textWrap: "wrap",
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
            <Tooltip title="点赞" {...tooltipProps}>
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
            <Tooltip title="不满意" {...tooltipProps}>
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
            <Tooltip title={copied ? "已复制" : "复制"} {...tooltipProps}>
              <FeedbackButton
                size={"small"}
                icon={copied
                  ? <CheckOutlined style={{ color: DEFAULT_PRIMARY_COLOR }} />
                  : (copyIcons[index] || <CopyIcon color={"#909090"} />)
                }
                onClick={() => {
                  handleCopyCode(message.text, index);
                  setCopied(true);
                  setTimeout(() => setCopied(false), 2000);
                }}
              />
            </Tooltip>
            <Tooltip title="重试" {...tooltipProps}>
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
                  <DocImage
                    key={`img-${index}-${imageIndex}-${imageDoc.img_id || imageIndex}`}
                    doc={imageDoc}
                    imageIndex={imageIndex}
                    messageIndex={index}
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
                  <DocItemWrapper key={`doc-${index}-${docIndex}`} style={{ marginBottom: "20px" }}>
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
                  </DocItemWrapper>
                ))}
              </DocsContainer>
            )}
          </>
        )}

        {message.sender === "assistant" && !message.error && message.isEnd && (() => {
          const nonImageSources = (sourceFiles || []).filter((f) => {
            if (!f.url) return true;
            return !(
              f.url.startsWith("data:image/") ||
              /\.(jpg|jpeg|png|gif|webp|bmp|svg)$/i.test(f.url)
            );
          });
          if (nonImageSources.length === 0 || !onPreviewFile) return null;
          return (
            <SourceSection>
              <SourceDivider />
              <SourceHeader>
                <SourceHeaderLeft>
                  <FileTextOutlined style={{ color: "#f59e0b" }} />
                  <SourceTitle>来源</SourceTitle>
                </SourceHeaderLeft>
                <SourceCount>{nonImageSources.length} 个来源</SourceCount>
              </SourceHeader>
              <SourceList>
                {nonImageSources.map((file, i) => (
                  <SourceItem key={`src-${index}-${i}-${file.fileName}`}>
                    <SourceBadge>{i + 1}</SourceBadge>
                    <SourceName
                      title={file.fileName}
                      onClick={() => onPreviewFile({ fileName: file.fileName })}
                    >
                      {file.fileName}
                    </SourceName>
                    <Tooltip title="预览文件" {...tooltipProps}>
                      <SourceEyeButton
                        type="button"
                        aria-label="预览文件"
                        onClick={() => onPreviewFile({ fileName: file.fileName })}
                      >
                        <EyeOutlined />
                      </SourceEyeButton>
                    </Tooltip>
                  </SourceItem>
                ))}
              </SourceList>
            </SourceSection>
          );
        })()}
      </MessageCard>
    </div>
  );
};

// Styled Components
const MessageCard = styled(Card)`
  border: none !important;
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
  border-left: solid 1px #d9d9d9;
  padding-left: 10px;
  position: relative;
  line-height: 1.8;
  @media (max-width: 1535px) {
    font-size: 12px;
  }
  ol,
  ul {
    padding-left: 12px;
  }
`;

const ThinkContent = styled.div`
  word-break: break-word;
  overflow-wrap: break-word;
`;

const ThinkButton = styled.div`
  color: #6b7280;
  font-size: 10px;
  padding: 4px 8px;
  border-radius: 8px;
  display: flex;
  align-items: center;
  box-shadow: 0 1px 3px #d9d9d9;
  cursor: pointer;
  user-select: none;
  background: #f3f4f6;
  width: -moz-fit-content;
  width: fit-content;
  &:hover {
    background: #e5e7eb;
  }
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
    background-color: transparent !important;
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

// 重命名为 DocItemWrapper 避免与类型 DocItem 冲突
const DocItemWrapper = styled.div`
  margin-bottom: 10px;
`;

const DocContent = styled.div`
  margin-top: 8px;
  color: #444;
`;

const ImagePlaceholder = styled.div`
  width: 100px;
  height: 100px;
  display: flex;
  align-items: center;
  justify-content: center;
  background-color: #f5f5f5;
  border-radius: 10px;
  border: 1px dashed #d9d9d9;
`;

const SourceSection = styled.div`
  margin-top: 24px;
`;

const SourceDivider = styled.div`
  height: 1px;
  background: #ececec;
  margin-bottom: 16px;
`;

const SourceHeader = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 10px;
`;

const SourceHeaderLeft = styled.div`
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 14px;
`;

const SourceTitle = styled.span`
  color: #f59e0b;
  font-weight: 500;
`;

const SourceCount = styled.span`
  color: #9ca3af;
  font-size: 12px;
`;

const SourceList = styled.div`
  display: flex;
  flex-direction: column;
  gap: 6px;
`;

const SourceItem = styled.div`
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 6px 4px;
  border-radius: 6px;
  &:hover {
    background: #fafbfc;
  }
`;

const SourceBadge = styled.span`
  flex-shrink: 0;
  width: 20px;
  height: 20px;
  border-radius: 50%;
  background: #fff4d6;
  color: #b58200;
  font-size: 12px;
  font-weight: 500;
  display: inline-flex;
  align-items: center;
  justify-content: center;
`;

const SourceName = styled.span`
  flex: 1;
  min-width: 0;
  font-size: 14px;
  color: #1f1f1f;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  cursor: pointer;
  &:hover {
    color: #4a82ea;
  }
`;

const SourceEyeButton = styled.button`
  border: none;
  background: transparent;
  color: #9ca3af;
  cursor: pointer;
  font-size: 16px;
  padding: 4px;
  border-radius: 4px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  transition: background 0.15s, color 0.15s;
  &:hover {
    background: #f3f4f6;
    color: #4a82ea;
  }
`;

export default AssistantMessageCard;
