import {
  CloseOutlined,
  CopyOutlined,
  DownloadOutlined,
} from "@ant-design/icons";
import { Button, Dropdown, MenuProps, message, Modal, Skeleton, Space, Tooltip } from "antd";
import { Document, HeadingLevel,Packer, Paragraph, TextRun } from "docx";
import { saveAs } from "file-saver";
import { QRCodeCanvas } from "qrcode.react";
import React, { useState } from "react";
// 用 react-icons 替代本地 SVG
import { SiTiktok,SiWechat, SiX } from "react-icons/si";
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
  fullReportLoading: boolean; // 是否加载全量报告
}

const ReportContentPanel: React.FC<ReportContentPanelProps> = ({
  reportTitle,
  fullReportContent,
  onCloseReportContent,
  fullReportLoading,
}) => {
  const [showQr, setShowQr] = useState(false);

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
      const blob = new Blob([fullReportContent], { type: "text/markdown;charset=utf-8" });
      saveAs(blob, `${reportTitle}.md`);
      message.success("Markdown 文件下载成功");
    }
  };

  // const handleDownload = () => {
  //   if (fullReportContent) {
  //     const blob = new Blob([fullReportContent], { type: "text/markdown" });
  //     const url = URL.createObjectURL(blob);
  //     const a = document.createElement("a");
  //     a.href = url;
  //     a.download = "报告.md";
  //     a.click();
  //     URL.revokeObjectURL(url);
  //   }
  // };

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

  // 解析 Markdown 到 DOCX 段落
  const parseMarkdownToDocx = (markdown: string): Paragraph[] => {
    const lines = markdown.split("\n");
    const paragraphs: Paragraph[] = [];

    for (const line of lines) {
      if (line.trim() === "") {
        // 空行
        paragraphs.push(new Paragraph({ children: [new TextRun("")]}));
      } else if (line.startsWith("# ")) {
        // 一级标题
        paragraphs.push(new Paragraph({
          heading: HeadingLevel.HEADING_1,
          children: [new TextRun({ text: line.substring(2), bold: true, size: 32 })],
        }));
      } else if (line.startsWith("## ")) {
        // 二级标题
        paragraphs.push(new Paragraph({
          heading: HeadingLevel.HEADING_2,
          children: [new TextRun({ text: line.substring(3), bold: true, size: 28 })],
        }));
      } else if (line.startsWith("### ")) {
        // 三级标题
        paragraphs.push(new Paragraph({
          heading: HeadingLevel.HEADING_3,
          children: [new TextRun({ text: line.substring(4), bold: true, size: 24 })],
        }));
      } else {
        // 普通段落
        const textRuns: TextRun[] = [];
        const parts = line.split(/(\*\*.*?\*\*|\*.*?\*)/);

        for (const part of parts) {
          if (part.startsWith("**") && part.endsWith("**")) {
            // 粗体
            textRuns.push(new TextRun({
              text: part.substring(2, part.length - 2),
              bold: true,
            }));
          } else if (part.startsWith("*") && part.endsWith("*")) {
            // 斜体
            textRuns.push(new TextRun({
              text: part.substring(1, part.length - 1),
              italics: true,
            }));
          } else if (part.trim()) {
            // 普通文本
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


  const downloadDOCX = async () => {
    if (!fullReportContent) return;

    try {
      message.loading("正在生成 DOCX 文件...", 0);

      // 解析 Markdown 内容
      const paragraphs = parseMarkdownToDocx(fullReportContent);

      // 创建文档
      const doc = new Document({
        sections: [{
          properties: {},
          children: paragraphs,
        }],
      });

      // 生成并下载
      const buffer = await Packer.toBuffer(doc);
      const blob = new Blob([buffer], {
        type: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      });

      saveAs(blob, `${reportTitle}.docx`);

      message.destroy();
      message.success("DOCX 文件下载成功");
    } catch (error) {
      message.destroy();
      message.error("DOCX 生成失败，请稍后重试");
      console.error("DOCX generation error:", error);
    }
  };

  const handleShareX = () => {
    const url = `https://twitter.com/intent/tweet?text=${encodeURIComponent(
      (fullReportContent || "").slice(0, 200) +
        (fullReportContent && fullReportContent.length > 200 ? "..." : ""),
    )}`;
    window.open(url, "_blank");
  };

  const handleShareTikTok = () => {
    window.open("https://www.tiktok.com/", "_blank");
    message.info("请在 TikTok 内手动发布内容");
  };

  const handleShareWechat = () => {
    setShowQr(true);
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
          {/* <Tooltip title="微信扫码分享">
            <Button
              type="text"
              icon={<SiWechat style={{ fontSize: 20, color: "#09bb07" }} />}
              onClick={handleShareWechat}
            />
          </Tooltip>
          <Tooltip title="分享到 X">
            <Button
              type="text"
              icon={<SiX style={{ fontSize: 20, color: "#222" }} />}
              onClick={handleShareX}
            />
          </Tooltip>
          <Tooltip title="分享到 TikTok">
            <Button
              type="text"
              icon={<SiTiktok style={{ fontSize: 20, color: "#000" }} />}
              onClick={handleShareTikTok}
            />
          </Tooltip> */}
          <Button className="close-btn" icon={<CloseOutlined />} onClick={onCloseReportContent} />
        </ButtonGroup>
        {/* <Modal
          open={showQr}
          onCancel={() => setShowQr(false)}
          footer={null}
          title="微信扫码分享页面"
        >
          <div style={{ textAlign: "center", padding: 16 }}>
            <QRCodeCanvas value={window.location.href} size={200} />
            <div style={{ marginTop: 16, color: "#888" }}>
              用微信或其他扫码工具扫描上方二维码分享本页面链接。
            </div>
          </div>
        </Modal> */}
      </ReportContentHeader>
      <ReportContentArea>
        <Markdown
          remarkPlugins={[remarkGfm, remarkMath]}
          rehypePlugins={[rehypeKatex]}
        >
          {fullReportContent || ""}
        </Markdown>
        {fullReportLoading && (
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
