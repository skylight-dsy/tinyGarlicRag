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
  copyHtmlToClipboard,
  copyToClipboard,
  downloadDocx,
  downloadHtmlAsDocx,
  downloadHtmlAsMarkdown,
  downloadMarkdown,
} from "../utils/downloadUtils";

interface ReportHeaderProps {
  reportTitle: string;
  content?: string;
  hasContent: boolean;
  isEditing: boolean;
  onEdit: () => void;
  onClose?: () => void;
  /** Fix 6: 如果有编辑后的 HTML，复制/下载优先使用它 */
  editedHtml?: string | null;
}

export const ReportHeader: React.FC<ReportHeaderProps> = ({
  reportTitle,
  content,
  hasContent,
  isEditing,
  onEdit,
  onClose,
  editedHtml,
}) => {
  const handleCopy = async () => {
    if (editedHtml) {
      // Fix 6: 有编辑内容时，复制富文本 HTML
      await copyHtmlToClipboard(editedHtml);
    } else if (content) {
      await copyToClipboard(content);
    }
  };

  const handleDownload = (format: "markdown" | "docx") => {
    if (editedHtml) {
      // Fix 6: 有编辑内容时，使用 HTML 转换
      switch (format) {
        case "markdown": downloadHtmlAsMarkdown(editedHtml, reportTitle); break;
        case "docx": downloadHtmlAsDocx(editedHtml, reportTitle); break;
      }
    } else if (content) {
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
