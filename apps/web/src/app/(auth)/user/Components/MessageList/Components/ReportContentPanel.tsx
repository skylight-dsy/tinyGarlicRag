import {
  CloseOutlined,
  CopyOutlined,
  DownloadOutlined,
} from "@ant-design/icons";
import { Button, message, Modal, Skeleton, Space, Tooltip } from "antd";
import { QRCodeCanvas } from "qrcode.react";
import React, { useState } from "react";
// 用 react-icons 替代本地 SVG
import { SiTiktok,SiWechat, SiX } from "react-icons/si";
import Markdown from "react-markdown";
import rehypeKatex from "rehype-katex";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";
import styled from "styled-components";

interface ReportContentPanelProps {
  fullReportContent?: string;
  onCloseReportContent?: () => void;
  fullReportLoading: boolean; // 是否加载全量报告
}

const ReportContentPanel: React.FC<ReportContentPanelProps> = ({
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

  const handleDownload = () => {
    if (fullReportContent) {
      const blob = new Blob([fullReportContent], { type: "text/markdown" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "报告.md";
      a.click();
      URL.revokeObjectURL(url);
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
          <Button type="text" icon={<CopyOutlined />} onClick={handleCopy}>
            复制
          </Button>
          <Button type="text" icon={<DownloadOutlined />} onClick={handleDownload}>
            下载
          </Button>
          <Tooltip title="微信扫码分享">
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
          </Tooltip>
          <Button type="text" icon={<CloseOutlined />} onClick={onCloseReportContent} />
        </ButtonGroup>
        <Modal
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
        </Modal>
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
  padding: 20px 0px 15px 40px;
  overflow: auto;
  position: relative;
  display: flex;
  flex-direction: column;
  &::-webkit-scrollbar { display: none; }
  -ms-overflow-style: none;
  scrollbar-width: none;
`;

const ButtonGroup = styled(Space)`
  position: absolute;
  top: 12px;
  right: 24px;
  z-index: 10;
  border-radius: 24px;
  padding: 2px 10px;
  box-shadow: 0 2px 8px rgba(0,0,0,0.02);
  .ant-btn {
    font-size: 16px;
    padding: 0 10px;
    height: 32px;
    background: transparent;
    border: none;
    color: #444;
    &:hover {
      color: #4A82EA;
      background: #f4f6fa;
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
  overflow: auto;
  flex: 1 1 0;
  position: relative;
  &::-webkit-scrollbar { display: none; }
  -ms-overflow-style: none;
  scrollbar-width: none;
`;

const ReportContentHeader = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-weight: bold;
  font-size: 18px;
  margin-bottom: 20px;
`;
