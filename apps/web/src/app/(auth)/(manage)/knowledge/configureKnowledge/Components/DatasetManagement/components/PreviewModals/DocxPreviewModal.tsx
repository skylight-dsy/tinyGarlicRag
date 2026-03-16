// components/PreviewModals/DocxPreviewModal.tsx
import { Button, Modal } from "antd";
import React from "react";

import { docxStyles } from "./styles";

interface DocxPreviewModalProps {
  visible: boolean;
  fileName: string;
  html: string;
  onClose: () => void;
}

export const DocxPreviewModal: React.FC<DocxPreviewModalProps> = ({
  visible,
  fileName,
  html,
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
        <style>{docxStyles}</style>
        <div
          className="docx-preview"
          dangerouslySetInnerHTML={{ __html: html }}
        />
      </div>
    </Modal>
  );
};
