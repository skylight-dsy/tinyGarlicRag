import {
  CloseOutlined,
  CopyOutlined,
  DownloadOutlined,
} from "@ant-design/icons";
import { Button, Dropdown, MenuProps, message, Skeleton, Space } from "antd";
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
}

const ReportContentPanel: React.FC<ReportContentPanelProps> = ({
  reportTitle,
  fullReportContent,
  onCloseReportContent,
  fullReportLoading,
  isStatic,
}) => {
  const [displayedContent, setDisplayedContent] = useState<string>("");
  const [isStreaming, setIsStreaming] = useState(false);
  const [isPageVisible, setIsPageVisible] = useState(true);

  // 用 ref 记录目标内容和当前动画下标
  const targetContentRef = useRef<string>("");
  const streamIndexRef = useRef<number>(0);
  const streamTaskRef = useRef<Promise<void> | null>(null);
  const cancelRef = useRef(false);
  const streamingRef = useRef(false);
  const isPageVisibleRef = useRef(true);

  // 记录上一次的 fullReportContent，用于检测是否是新报告
  const prevContentRef = useRef<string>("");

  // 同步 isPageVisible 到 ref
  useEffect(() => {
    isPageVisibleRef.current = isPageVisible;
  }, [isPageVisible]);

  // 监听页面可见性
  useEffect(() => {
    const handleVisibilityChange = () => {
      const isVisible = document.visibilityState === "visible";
      setIsPageVisible(isVisible);

      // 页面不可见时，直接显示剩余内容
      if (!isVisible && targetContentRef.current.length > streamIndexRef.current) {
        cancelRef.current = true;
        setDisplayedContent(targetContentRef.current);
        streamIndexRef.current = targetContentRef.current.length;
        streamingRef.current = false;
        setIsStreaming(false);
      }
      // 页面可见时，如果还有内容未显示且不在流式中，继续流式输出
      else if (isVisible && !streamingRef.current && targetContentRef.current.length > streamIndexRef.current) {
        cancelRef.current = false;
        streamTaskRef.current = streamContent();
      }
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);
    return () => {
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, []);

  // 基于流控的流式动画（async/await + setTimeout）
  const streamContent = useCallback(async () => {
    // 防止重复启动
    if (streamingRef.current) {
      return;
    }

    streamingRef.current = true;
    setIsStreaming(true);

    let lastTime = Date.now();
    cancelRef.current = false;

    while (streamIndexRef.current < targetContentRef.current.length && !cancelRef.current) {
      // 检查页面是否可见，不可见则直接显示剩余内容
      if (!isPageVisibleRef.current) {
        setDisplayedContent(targetContentRef.current);
        streamIndexRef.current = targetContentRef.current.length;
        streamingRef.current = false;
        setIsStreaming(false);
        return;
      }

      streamIndexRef.current++;
      setDisplayedContent(targetContentRef.current.slice(0, streamIndexRef.current));

      // 流控：每 50ms 输出一次
      const now = Date.now();
      const elapsed = now - lastTime;
      if (elapsed < 50) {
        await new Promise((resolve) => setTimeout(resolve, 50 - elapsed));
      }
      lastTime = Date.now();
    }

    // 流式输出完成
    streamingRef.current = false;
    setIsStreaming(false);
  }, []);

  // 检测是否是新报告开始（内容不是以之前内容为前缀）
  const isNewReport = useCallback((newContent: string, prevContent: string): boolean => {
    if (!prevContent || !newContent) return true;
    // 如果新内容不是以之前显示内容为前缀，说明是新报告
    return !newContent.startsWith(prevContent.slice(0, Math.min(prevContent.length, 100)));
  }, []);

  // 断点续播流式动画
  useEffect(() => {
    // 内容为空时重置
    if (!fullReportContent) {
      cancelRef.current = true;
      setDisplayedContent("");
      targetContentRef.current = "";
      streamIndexRef.current = 0;
      streamingRef.current = false;
      setIsStreaming(false);
      prevContentRef.current = "";
      return;
    }

    // 静态模式直接显示
    if (isStatic) {
      cancelRef.current = true;
      setDisplayedContent(fullReportContent);
      targetContentRef.current = fullReportContent;
      streamIndexRef.current = fullReportContent.length;
      streamingRef.current = false;
      setIsStreaming(false);
      prevContentRef.current = fullReportContent;
      return;
    }

    // 检测是否是新报告开始生成
    const currentDisplayed = targetContentRef.current;
    const isNew = isNewReport(fullReportContent, currentDisplayed);

    if (isNew) {
      console.log("检测到新报告开始生成，重置状态");
      // 取消当前流式任务
      cancelRef.current = true;

      // 重置所有状态
      setDisplayedContent("");
      targetContentRef.current = fullReportContent;
      streamIndexRef.current = 0;
      streamingRef.current = false;
      setIsStreaming(false);

      // 页面不可见时直接显示
      if (!isPageVisible) {
        setDisplayedContent(fullReportContent);
        streamIndexRef.current = fullReportContent.length;
        prevContentRef.current = fullReportContent;
        return;
      }

      // 延迟启动新的流式任务，确保取消操作完成
      setTimeout(() => {
        cancelRef.current = false;
        streamTaskRef.current = streamContent();
      }, 10);

      prevContentRef.current = fullReportContent;
      return;
    }

    // 页面不可见时，直接显示所有内容
    if (!isPageVisible) {
      cancelRef.current = true;
      setDisplayedContent(fullReportContent);
      targetContentRef.current = fullReportContent;
      streamIndexRef.current = fullReportContent.length;
      streamingRef.current = false;
      setIsStreaming(false);
      prevContentRef.current = fullReportContent;
      return;
    }

    // 更新目标内容
    targetContentRef.current = fullReportContent;
    prevContentRef.current = fullReportContent;

    // 如果当前没有在流式输出，且还有内容未显示，启动流式任务
    if (!streamingRef.current && fullReportContent.length > streamIndexRef.current) {
      cancelRef.current = false;
      streamTaskRef.current = streamContent();
    }
    // 如果正在流式输出，目标内容已经更新，流式任务会自动继续

  }, [fullReportContent, isStatic, isPageVisible, streamContent, isNewReport]);

  // 组件卸载时取消流式任务
  useEffect(() => {
    return () => {
      cancelRef.current = true;
    };
  }, []);

  // 复制内容
  const handleCopy = async () => {
    if (fullReportContent) {
      try {
        const textarea = document.createElement("textarea");
        textarea.value = fullReportContent;
        textarea.style.position = "fixed";
        textarea.style.opacity = "0";
        document.body.appendChild(textarea);
        textarea.select();
        document.execCommand("copy");
        document.body.removeChild(textarea);
        message.success("已复制到剪贴板");
      } catch {
        message.error("复制失败，请手动复制内容");
      }
    }
  };

  // 文件名清理函数
  function sanitizeFilename(filename: string) {
    return filename.replace(/[\\/:*?"<>|]/g, "_");
  }

  // 下载 Markdown 文件
  const downloadMarkdown = () => {
    if (fullReportContent) {
      // ✅ 在内容前添加标题作为一级标题
      const contentWithTitle = `# ${reportTitle}\n\n${fullReportContent}`;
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
        paragraphs.push(new Paragraph({
          heading: HeadingLevel.HEADING_1,
          children: [new TextRun({ text: line.substring(2), bold: true, size: 32 })],
        }));
      } else if (line.startsWith("## ")) {
        paragraphs.push(new Paragraph({
          heading: HeadingLevel.HEADING_2,
          children: [new TextRun({ text: line.substring(3), bold: true, size: 28 })],
        }));
      } else if (line.startsWith("### ")) {
        paragraphs.push(new Paragraph({
          heading: HeadingLevel.HEADING_3,
          children: [new TextRun({ text: line.substring(4), bold: true, size: 24 })],
        }));
      } else {
        const textRuns: TextRun[] = [];
        const parts = line.split(/(\*\*.*?\*\*|\*.*?\*)/);

        for (const part of parts) {
          if (part.startsWith("**") && part.endsWith("**")) {
            textRuns.push(new TextRun({
              text: part.substring(2, part.length - 2),
              bold: true,
            }));
          } else if (part.startsWith("*") && part.endsWith("*")) {
            textRuns.push(new TextRun({
              text: part.substring(1, part.length - 1),
              italics: true,
            }));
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
    if (!fullReportContent) return;
    try {
      message.loading("正在生成 DOCX 文件...", 0);
      // ✅ 在内容前添加标题作为一级标题
      const contentWithTitle = `# ${reportTitle}\n\n${fullReportContent}`;
      const paragraphs = parseMarkdownToDocx(contentWithTitle);
      const doc = new Document({
        sections: [{
          properties: {},
          children: paragraphs,
        }],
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
  const handleDownload = (format: "markdown" | "pdf" | "docx") => {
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

  return (
    <RightPanel>
      <ReportContentHeader>
        <ButtonGroup>
          <Button className="action-btn" icon={<CopyOutlined />} onClick={handleCopy}>
            复制
          </Button>
          <Dropdown menu={{ items: downloadMenuItems }} placement="bottomRight">
            <Button className="action-btn" icon={<DownloadOutlined />}>
              下载
            </Button>
          </Dropdown>
          <Button className="close-btn" icon={<CloseOutlined />} onClick={onCloseReportContent} />
        </ButtonGroup>
      </ReportContentHeader>
      <ReportContentArea>
        <Markdown
          remarkPlugins={[remarkGfm, remarkMath]}
          rehypePlugins={[rehypeKatex]}
        >
          {displayedContent}
        </Markdown>
        {(fullReportLoading || isStreaming) && (
          <div style={{ marginTop: 24 }}>
            <Skeleton active paragraph={{ rows: 8, width: "100%" }} title={false} />
          </div>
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
      &:hover {
        color: ${DEFAULT_PRIMARY_COLOR};
        background: #f5f9ff;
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
