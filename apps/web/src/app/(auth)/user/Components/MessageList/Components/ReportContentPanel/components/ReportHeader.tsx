import {
  CloseOutlined,
  CopyOutlined,
  DownloadOutlined,
} from "@ant-design/icons";
import { Button, Dropdown, MenuProps } from "antd";
import React from "react";

import { ButtonGroup, ReportContentHeader } from "../styles";
import { copyToClipboard, downloadDocx,downloadMarkdown } from "../utils/downloadUtils";

interface ReportHeaderProps {
  reportTitle: string;
  content?: string;
  hasContent: boolean;
  onClose?: () => void;
}

export const ReportHeader: React.FC<ReportHeaderProps> = ({
  reportTitle,
  content,
  hasContent,
  onClose,
}) => {
  const handleCopy = async () => {
    if (content) {
      await copyToClipboard(content);
    }
  };

  const handleDownload = (format: "markdown" | "docx") => {
    if (!content) return;

    switch (format) {
      case "markdown":
        downloadMarkdown(content, reportTitle);
        break;
      case "docx":
        downloadDocx(content, reportTitle);
        break;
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
        <Dropdown
          menu={{ items: downloadMenuItems }}
          placement="bottomRight"
          disabled={!hasContent}
        >
          <Button
            className="action-btn"
            icon={<DownloadOutlined />}
            disabled={!hasContent}
          >
            下载
          </Button>
        </Dropdown>
        <Button
          className="close-btn"
          icon={<CloseOutlined />}
          onClick={onClose}
        />
      </ButtonGroup>
    </ReportContentHeader>
  );
};
