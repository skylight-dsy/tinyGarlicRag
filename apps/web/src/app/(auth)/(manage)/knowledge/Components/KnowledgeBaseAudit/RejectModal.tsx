// Components/KnowledgeBaseAudit/RejectModal.tsx
"use client";

import { Input, Modal } from "antd";

interface RejectModalProps {
  visible: boolean;
  loading: boolean;
  rejectReason: string;
  onReasonChange: (reason: string) => void;
  onConfirm: () => void;
  onCancel: () => void;
}

function RejectModal({
  visible,
  loading,
  rejectReason,
  onReasonChange,
  onConfirm,
  onCancel,
}: RejectModalProps) {
  return (
    <Modal
      title="拒绝原因"
      open={visible}
      onOk={onConfirm}
      onCancel={onCancel}
      okText="确认拒绝"
      cancelText="取消"
      confirmLoading={loading}
    >
      <Input.TextArea
        rows={4}
        placeholder="请输入拒绝原因"
        value={rejectReason}
        onChange={(e) => onReasonChange(e.target.value)}
        maxLength={500}
        showCount
      />
    </Modal>
  );
}

export default RejectModal;
