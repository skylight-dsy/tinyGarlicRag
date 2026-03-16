// components/PreviewModals/MdPreviewModal.tsx
import { Button, Modal } from "antd";
import React from "react";
import ReactMarkdown from "react-markdown";

import { markdownStyles } from "./styles";

interface MdPreviewModalProps {
  visible: boolean;
  fileName: string;
  content: string;
  onClose: () => void;
}

export const MdPreviewModal: React.FC<MdPreviewModalProps> = ({
  visible,
  fileName,
  content,
  onClose,
}) => {
  return (
    <Modal
      title={fileName}
      open={visible}
      onCancel={onClose}
      footer={[
        <Button key="close" onClick={onClose}>
          关闭
        </Button>,
      ]}
      width={900}
      style={{ top: 20 }}
    >
      <div
        style={{
          maxHeight: "70vh",
          overflow: "auto",
          padding: "24px",
          backgroundColor: "#fff",
          borderRadius: "4px",
        }}
      >
        <style>{markdownStyles}</style>
        <div className="markdown-preview">
          <ReactMarkdown>{content}</ReactMarkdown>
        </div>
      </div>
    </Modal>
  );
};
