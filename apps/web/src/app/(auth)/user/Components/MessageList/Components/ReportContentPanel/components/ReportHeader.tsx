import {
  CloseOutlined,
  CopyOutlined,
  DownloadOutlined,
  EditOutlined,
} from "@ant-design/icons";
import { Button, Dropdown, MenuProps } from "antd";
import React from "react";

import { ButtonGroup, ReportContentHeader } from "../styles";
import {
  copyToClipboard,
  downloadDocx,
  downloadMarkdown,
} from "../utils/downloadUtils";

interface ReportHeaderProps {
  reportTitle: string;
  content?: string;
  hasContent: boolean;
  isEditing: boolean;
  onEdit: () => void;
  onClose?: () => void;
}

export const ReportHeader: React.FC<ReportHeaderProps> = ({
  reportTitle,
  content,
  hasContent,
  isEditing,
  onEdit,
  onClose,
}) => {
  const handleCopy = async () => {
    if (content) {
      await copyToClipboard(content);
    }
  };

  const handleDownload = (format: "markdown" | "docx") => {
    if (content) {
      switch (format) {
        case "markdown": downloadMarkdown(content, reportTitle); break;
        case "docx": downloadDocx(content, reportTitle); break;
      }
    }
  };

  const downloadMenuItems: MenuProps["items"] = [
    { key: "markdown", label: "Markdown (.md)", onClick: () => handleDownload("markdown") },
    { key: "docx", label: "Word (.docx)", onClick: () => handleDownload("docx") },
  ];

  return (
    <ReportContentHeader>
      <ButtonGroup>
        {!isEditing && (
          <Button
            className="action-btn"
            icon={<EditOutlined />}
            onClick={onEdit}
            disabled={!hasContent}
          >
            编辑文档
          </Button>
        )}
        <Button
          className="action-btn"
          icon={<CopyOutlined />}
          onClick={handleCopy}
          disabled={!hasContent || isEditing}
        >
          复制
        </Button>
        <Dropdown
          menu={{ items: downloadMenuItems }}
          placement="bottomRight"
          disabled={!hasContent || isEditing}
        >
          <Button
            className="action-btn"
            icon={<DownloadOutlined />}
            disabled={!hasContent || isEditing}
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
