import {
  CloseOutlined,
  CopyOutlined,
  DownloadOutlined,
  ReloadOutlined,
} from "@ant-design/icons";
import { Button, Dropdown, Empty, MenuProps, message, Skeleton, Space } from "antd";
import { Document, HeadingLevel, Packer, Paragraph, TextRun } from "docx";
import { saveAs } from "file-saver";
import React, { useCallback, useEffect, useRef, useState } from "react";
import Markdown from "react-markdown";
import rehypeKatex from "rehype-katex";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";
import { DEFAULT_PRIMARY_COLOR } from "src/app/clientLayout";
import styled from "styled-components";

interface ReportContentPanelProps {
  reportTitle: string;
  fullReportContent?: string;
  onCloseReportContent?: () => void;
  fullReportLoading: boolean;
  isStatic?: boolean;
  loadError?: string;
  onRetry?: () => void;
}

const ReportContentPanel: React.FC<ReportContentPanelProps> = ({
  reportTitle,
  fullReportContent,
  onCloseReportContent,
  fullReportLoading,
  isStatic,
  loadError,
  onRetry,
}) => {
  const [displayedContent, setDisplayedContent] = useState<string>("");
  const [isStreaming, setIsStreaming] = useState(false);

  // 用 ref 记录目标内容和当前动画下标
  const targetContentRef = useRef<string>("");
  const streamIndexRef = useRef<number>(0);
  const cancelRef = useRef(false);
  const streamingRef = useRef(false);
  const isPageVisibleRef = useRef(true);
  const isMountedRef = useRef(true);

  // 监听页面可见性
  useEffect(() => {
    const handleVisibilityChange = () => {
      const isVisible = document.visibilityState === "visible";
      isPageVisibleRef.current = isVisible;

      // 页面不可见时，直接显示剩余内容
      if (!isVisible && targetContentRef.current.length > streamIndexRef.current) {
        cancelRef.current = true;
        setDisplayedContent(targetContentRef.current);
        streamIndexRef.current = targetContentRef.current.length;
        streamingRef.current = false;
        setIsStreaming(false);
      }
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);
    return () => {
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, []);

  // 流式输出动画
  const streamContent = useCallback(async () => {
    if (streamingRef.current || !isMountedRef.current) {
      return;
    }

    streamingRef.current = true;
    setIsStreaming(true);
    cancelRef.current = false;

    let lastTime = Date.now();

    while (
      streamIndexRef.current < targetContentRef.current.length &&
      !cancelRef.current &&
      isMountedRef.current
    ) {
      // 页面不可见时直接显示剩余内容
      if (!isPageVisibleRef.current) {
        if (isMountedRef.current) {
          setDisplayedContent(targetContentRef.current);
          streamIndexRef.current = targetContentRef.current.length;
        }
        break;
      }

      streamIndexRef.current++;
      if (isMountedRef.current) {
        setDisplayedContent(targetContentRef.current.slice(0, streamIndexRef.current));
      }

      // 流控：每 30ms 输出一次
      const now = Date.now();
      const elapsed = now - lastTime;
      if (elapsed < 30) {
        await new Promise((resolve) => setTimeout(resolve, 30 - elapsed));
      }
      lastTime = Date.now();
    }

    streamingRef.current = false;
    if (isMountedRef.current) {
      setIsStreaming(false);
    }
  }, []);

  // 重置状态
  const resetState = useCallback(() => {
    cancelRef.current = true;
    setDisplayedContent("");
    targetContentRef.current = "";
    streamIndexRef.current = 0;
    streamingRef.current = false;
    setIsStreaming(false);
  }, []);

  // 监听内容变化
  useEffect(() => {
    isMountedRef.current = true;

    // 有加载错误时，重置状态
    if (loadError) {
      resetState();
      return;
    }

    // 内容为空时重置
    if (!fullReportContent) {
      resetState();
      return;
    }

    // 静态模式直接显示全部内容
    if (isStatic) {
      cancelRef.current = true;
      targetContentRef.current = fullReportContent;
      setDisplayedContent(fullReportContent);
      streamIndexRef.current = fullReportContent.length;
      streamingRef.current = false;
      setIsStreaming(false);
      return;
    }

    // 检测是否是新内容
    const isNewContent =
      !fullReportContent.startsWith(targetContentRef.current) ||
      targetContentRef.current.length === 0;

    if (isNewContent) {
      // 新内容，重置并重新开始流式输出
      cancelRef.current = true;
      streamingRef.current = false;

      setTimeout(() => {
        if (!isMountedRef.current) return;

        targetContentRef.current = fullReportContent;
        streamIndexRef.current = 0;
        setDisplayedContent("");
        cancelRef.current = false;

        // 页面不可见时直接显示
        if (!isPageVisibleRef.current) {
          setDisplayedContent(fullReportContent);
          streamIndexRef.current = fullReportContent.length;
        } else {
          streamContent();
        }
      }, 10);
    } else {
      // 内容追加，更新目标内容
      targetContentRef.current = fullReportContent;

      // 页面不可见时直接显示
      if (!isPageVisibleRef.current) {
        setDisplayedContent(fullReportContent);
        streamIndexRef.current = fullReportContent.length;
        return;
      }

      // 如果没有在流式输出，启动流式任务
      if (!streamingRef.current && fullReportContent.length > streamIndexRef.current) {
        cancelRef.current = false;
        streamContent();
      }
    }

    return () => {
      isMountedRef.current = false;
      cancelRef.current = true;
    };
  }, [fullReportContent, isStatic, loadError, streamContent, resetState]);

  // 复制内容
  const handleCopy = async () => {
    const contentToCopy = fullReportContent || displayedContent;
    if (contentToCopy) {
      try {
        await navigator.clipboard.writeText(contentToCopy);
        message.success("已复制到剪贴板");
      } catch {
        const textarea = document.createElement("textarea");
        textarea.value = contentToCopy;
        textarea.style.position = "fixed";
        textarea.style.opacity = "0";
        document.body.appendChild(textarea);
        textarea.select();
        document.execCommand("copy");
        document.body.removeChild(textarea);
        message.success("已复制到剪贴板");
      }
    }
  };

  // 文件名清理函数
  const sanitizeFilename = (filename: string) => {
    return filename.replace(/[\\/:*?"<>|]/g, "_");
  };

  // 下载 Markdown 文件
  const downloadMarkdown = () => {
    const content = fullReportContent || displayedContent;
    if (content) {
      const contentWithTitle = `# ${reportTitle}\n\n${content}`;
      const filename = sanitizeFilename(reportTitle || "报告");
      const blob = new Blob([contentWithTitle], { type: "text/markdown;charset=utf-8" });
      saveAs(blob, `${filename}.md`);
      message.success("Markdown 文件下载成功");
    }
  };

  // Markdown 转 DOCX 的解析函数
  const parseMarkdownToDocx = (markdown: string): Paragraph[] => {
    const lines = markdown.split("\n");
    const paragraphs: Paragraph[] = [];

    for (const line of lines) {
      if (line.trim() === "") {
        paragraphs.push(new Paragraph({ children: [new TextRun("")]}));
      } else if (line.startsWith("# ")) {
        paragraphs.push(
          new Paragraph({
            heading: HeadingLevel.HEADING_1,
            children: [new TextRun({ text: line.substring(2), bold: true, size: 32 })],
          }),
        );
      } else if (line.startsWith("## ")) {
        paragraphs.push(
          new Paragraph({
            heading: HeadingLevel.HEADING_2,
            children: [new TextRun({ text: line.substring(3), bold: true, size: 28 })],
          }),
        );
      } else if (line.startsWith("### ")) {
        paragraphs.push(
          new Paragraph({
            heading: HeadingLevel.HEADING_3,
            children: [new TextRun({ text: line.substring(4), bold: true, size: 24 })],
          }),
        );
      } else {
        const textRuns: TextRun[] = [];
        const parts = line.split(/(\*\*.*?\*\*|\*.*?\*)/);

        for (const part of parts) {
          if (part.startsWith("**") && part.endsWith("**")) {
            textRuns.push(
              new TextRun({
                text: part.substring(2, part.length - 2),
                bold: true,
              }),
            );
          } else if (part.startsWith("*") && part.endsWith("*")) {
            textRuns.push(
              new TextRun({
                text: part.substring(1, part.length - 1),
                italics: true,
              }),
            );
          } else if (part.trim()) {
            textRuns.push(new TextRun({ text: part }));
          }
        }
        if (textRuns.length > 0) {
          paragraphs.push(new Paragraph({ children: textRuns }));
        }
      }
    }
    return paragraphs;
  };

  // 下载 DOCX 文件
  const downloadDOCX = async () => {
    const content = fullReportContent || displayedContent;
    if (!content) return;

    try {
      message.loading("正在生成 DOCX 文件...", 0);
      const contentWithTitle = `# ${reportTitle}\n\n${content}`;
      const paragraphs = parseMarkdownToDocx(contentWithTitle);
      const doc = new Document({
        sections: [
          {
            properties: {},
            children: paragraphs,
          },
        ],
      });
      const buffer = await Packer.toBuffer(doc);
      const blob = new Blob([buffer as unknown as ArrayBuffer], {
        type: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      });
      const filename = sanitizeFilename(reportTitle || "报告");
      saveAs(blob, `${filename}.docx`);
      message.destroy();
      message.success("DOCX 文件下载成功");
    } catch (error) {
      message.destroy();
      message.error("DOCX 生成失败，请稍后重试");
      console.error("DOCX generation error:", error);
    }
  };

  // 处理下载
  const handleDownload = (format: "markdown" | "docx") => {
    switch (format) {
      case "markdown":
        downloadMarkdown();
        break;
      case "docx":
        downloadDOCX();
        break;
      default:
        downloadMarkdown();
    }
  };

  const downloadMenuItems: MenuProps["items"] = [
    {
      key: "markdown",
      label: "Markdown (.md)",
      onClick: () => handleDownload("markdown"),
    },
    {
      key: "docx",
      label: "Word (.docx)",
      onClick: () => handleDownload("docx"),
    },
  ];

  // 判断是否有内容可显示
  const hasContent = displayedContent || fullReportContent;
  const showLoading = fullReportLoading || isStreaming;

  // 渲染错误状态
  if (loadError) {
    return (
      <RightPanel>
        <ReportContentHeader>
          <ButtonGroup>
            <Button className="close-btn" icon={<CloseOutlined />} onClick={onCloseReportContent} />
          </ButtonGroup>
        </ReportContentHeader>
        <ErrorContainer>
          <Empty
            image={Empty.PRESENTED_IMAGE_SIMPLE}
            description={<ErrorText>{loadError}</ErrorText>}
          >
            {onRetry && (
              <Button type="primary" icon={<ReloadOutlined />} onClick={onRetry}>
                重新加载
              </Button>
            )}
          </Empty>
        </ErrorContainer>
      </RightPanel>
    );
  }

  // 渲染加载状态（没有内容但正在加载）
  if (!hasContent && fullReportLoading) {
    return (
      <RightPanel>
        <ReportContentHeader>
          <ButtonGroup>
            <Button className="close-btn" icon={<CloseOutlined />} onClick={onCloseReportContent} />
          </ButtonGroup>
        </ReportContentHeader>
        <ReportContentArea>
          <Skeleton active paragraph={{ rows: 12, width: "100%" }} title={{ width: "60%" }} />
        </ReportContentArea>
      </RightPanel>
    );
  }

  // 渲染空状态（没有内容且不在加载）
  if (!hasContent && !fullReportLoading) {
    return (
      <RightPanel>
        <ReportContentHeader>
          <ButtonGroup>
            <Button className="close-btn" icon={<CloseOutlined />} onClick={onCloseReportContent} />
          </ButtonGroup>
        </ReportContentHeader>
        <ErrorContainer>
          <Empty description="暂无报告内容" />
        </ErrorContainer>
      </RightPanel>
    );
  }

  // 正常渲染
  return (
    <RightPanel>
      <ReportContentHeader>
        <ButtonGroup>
          <Button
            className="action-btn"
            icon={<CopyOutlined />}
            onClick={handleCopy}
            disabled={!hasContent}
          >
            复制
          </Button>
          <Dropdown menu={{ items: downloadMenuItems }} placement="bottomRight" disabled={!hasContent}>
            <Button className="action-btn" icon={<DownloadOutlined />} disabled={!hasContent}>
              下载
            </Button>
          </Dropdown>
          <Button className="close-btn" icon={<CloseOutlined />} onClick={onCloseReportContent} />
        </ButtonGroup>
      </ReportContentHeader>
      <ReportContentArea>
        <Markdown remarkPlugins={[remarkGfm, remarkMath]} rehypePlugins={[rehypeKatex]}>
          {displayedContent}
        </Markdown>
        {showLoading && (
          <LoadingContainer>
            <Skeleton active paragraph={{ rows: 6, width: "100%" }} title={false} />
          </LoadingContainer>
        )}
      </ReportContentArea>
    </RightPanel>
  );
};

export default ReportContentPanel;

// 样式组件
const RightPanel = styled.div`
  flex: 1 1 0;
  min-width: 0;
  background: #fff;
  padding: 0px 0px 15px 40px;
  overflow: auto;
  position: relative;
  display: flex;
  flex-direction: column;
`;

const ButtonGroup = styled(Space)`
  width: 100%;
  justify-content: flex-end;
  padding: 2px 10px;
  &&&& .ant-btn {
    padding: 0 10px;
    height: 32px;
    border: none;
    color: #8c8c8c;
    box-shadow: none;

    &.action-btn {
      background-color: #f9f9f9;
      &:hover:not(:disabled) {
        color: ${DEFAULT_PRIMARY_COLOR};
        background: #f5f9ff;
      }
      &:disabled {
        background-color: #f5f5f5;
        color: #bfbfbf;
        cursor: not-allowed;
      }
    }

    &.close-btn {
      background-color: transparent;
      &:hover {
        color: #fff;
        background-color: #e81123;
      }
    }
  }
`;

const ReportContentArea = styled.div`
  font-size: 16px;
  color: #222;
  line-height: 1.8;
  white-space: pre-wrap;
  word-break: break-all;
  max-width: 100%;
  background: #fff;
  border-radius: 6px;
  padding: 0;
  flex: 1 1 0;
  position: relative;
`;

const ReportContentHeader = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-weight: bold;
  font-size: 18px;
  padding: 15px 0 10px 0;
  position: sticky;
  top: 0;
  z-index: 20;
  background-color: #fff;
`;

const ErrorContainer = styled.div`
  display: flex;
  justify-content: center;
  align-items: center;
  flex: 1;
  min-height: 300px;
`;

const ErrorText = styled.span`
  color: #999;
  font-size: 14px;
`;

const LoadingContainer = styled.div`
  margin-top: 24px;
`;
