// components/PreviewModals/TxtPreviewModal.tsx
import { Button, Modal } from "antd";
import React from "react";

interface TxtPreviewModalProps {
  visible: boolean;
  fileName: string;
  content: string;
  onClose: () => void;
}

export const TxtPreviewModal: React.FC<TxtPreviewModalProps> = ({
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
      width={800}
      style={{ top: 20 }}
    >
      <div
        style={{
          maxHeight: "70vh",
          overflow: "auto",
          padding: "16px",
          backgroundColor: "#f5f5f5",
          borderRadius: "4px",
          fontFamily: "monospace",
          fontSize: "14px",
          lineHeight: "1.6",
          whiteSpace: "pre-wrap",
          wordBreak: "break-word",
        }}
      >
        {content}
      </div>
    </Modal>
  );
};
