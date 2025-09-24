import {
  CloseOutlined,
  CopyOutlined,
  DownloadOutlined,
} from "@ant-design/icons";
import { Button, Dropdown, MenuProps, message, Skeleton, Space } from "antd";
import { Document, HeadingLevel, Packer, Paragraph, TextRun } from "docx";
import { saveAs } from "file-saver";
import React, { useEffect, useRef, useState } from "react";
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

const STREAM_INTERVAL = 15; // ms

const ReportContentPanel: React.FC<ReportContentPanelProps> = ({
  reportTitle,
  fullReportContent,
  onCloseReportContent,
  fullReportLoading,
  isStatic,
}) => {
  const [displayedContent, setDisplayedContent] = useState<string>("");
  const [isStreaming, setIsStreaming] = useState(false);
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  // 用 ref 记录目标内容和当前动画下标
  const targetContentRef = useRef<string>("");
  const streamIndexRef = useRef<number>(0);

  // 断点续播流式动画
  useEffect(() => {
    if (!fullReportContent) {
      setDisplayedContent("");
      targetContentRef.current = "";
      streamIndexRef.current = 0;
      setIsStreaming(false);
      return;
    }
    if (isStatic) {
      setDisplayedContent(fullReportContent);
      targetContentRef.current = fullReportContent;
      streamIndexRef.current = fullReportContent.length;
      setIsStreaming(false);
      return;
    }

    // 内容变短（重置），直接覆盖
    if (fullReportContent.length < displayedContent.length) {
      setDisplayedContent(fullReportContent);
      targetContentRef.current = fullReportContent;
      streamIndexRef.current = fullReportContent.length;
      setIsStreaming(false);
      return;
    }

    // 如果不是动画中，且内容变长，启动动画
    if (!isStreaming && fullReportContent.length > displayedContent.length) {
      targetContentRef.current = fullReportContent;
      streamIndexRef.current = displayedContent.length;
      setIsStreaming(true);

      const stream = () => {
        // 动画进行中，如果目标内容变长，自动续播
        const target = targetContentRef.current;
        const i = streamIndexRef.current;
        if (i < target.length) {
          setDisplayedContent(target.slice(0, i + 1));
          streamIndexRef.current = i + 1;
          timerRef.current = setTimeout(stream, STREAM_INTERVAL);
        } else {
          setIsStreaming(false);
        }
      };
      stream();
    }

    // 动画进行中，如果目标内容变长，只需更新目标内容，不重启动画
    if (isStreaming && fullReportContent.length > targetContentRef.current.length) {
      targetContentRef.current = fullReportContent;
    }


  }, [fullReportContent, isStatic]);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  // 其它函数不变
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

  const downloadMarkdown = () => {
    if (fullReportContent) {
      const filename = sanitizeFilename(reportTitle || "报告");
      const blob = new Blob([fullReportContent], { type: "text/markdown;charset=utf-8" });
      saveAs(blob, `${filename}.md`);
      message.success("Markdown 文件下载成功");
    }
  };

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

  function sanitizeFilename(filename: string) {
    return filename.replace(/[\\/:*?"<>|]/g, "_");
  }

  const downloadDOCX = async () => {
    if (!fullReportContent) return;
    try {
      message.loading("正在生成 DOCX 文件...", 0);
      const paragraphs = parseMarkdownToDocx(fullReportContent);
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

// 样式同前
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
