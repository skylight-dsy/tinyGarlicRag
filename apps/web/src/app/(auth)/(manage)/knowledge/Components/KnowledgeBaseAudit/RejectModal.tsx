// Components/KnowledgeBaseAudit/RejectModal.tsx
"use client";

import { Input, Modal } from "antd";
import styled from "styled-components";

interface RejectModalProps {
  visible: boolean;
  loading: boolean;
  rejectReason: string;
  onReasonChange: (reason: string) => void;
  onConfirm: () => void;
  onCancel: () => void;
}

const TextAreaWrapper = styled.div`
  position: relative;
  margin-top: 8px;
`;

const StyledTextArea = styled(Input.TextArea)`
  border-radius: 8px;
  border-color: #e8e8e8;
  font-size: 14px;
  resize: none;
  padding-bottom: 28px;

  &:hover,
  &:focus {
    border-color: #4a82ea;
    box-shadow: 0 0 0 2px rgba(74, 130, 234, 0.1);
  }
`;

const CharCount = styled.span<{ $nearLimit: boolean }>`
  position: absolute;
  bottom: 8px;
  right: 10px;
  font-size: 12px;
  color: ${({ $nearLimit }) => ($nearLimit ? "#ff4d4f" : "#bfbfbf")};
  pointer-events: none;
  line-height: 1;
`;

const ModalLabel = styled.p`
  margin: 0 0 4px;
  font-size: 13px;
  color: #595959;
`;

function RejectModal({
  visible,
  loading,
  rejectReason,
  onReasonChange,
  onConfirm,
  onCancel,
}: RejectModalProps) {
  const MAX = 500;
  const count = rejectReason.length;

  return (
    <Modal
      title="拒绝原因"
      open={visible}
      onOk={onConfirm}
      onCancel={onCancel}
      okText="确认拒绝"
      cancelText="取消"
      confirmLoading={loading}
      okButtonProps={{ danger: true }}
      width={480}
    >
      <ModalLabel>请说明拒绝该智能体的原因（必填）</ModalLabel>
      <TextAreaWrapper>
        <StyledTextArea
          rows={5}
          placeholder="请输入拒绝原因"
          value={rejectReason}
          onChange={(e) => onReasonChange(e.target.value)}
          maxLength={MAX}
        />
        <CharCount $nearLimit={count >= MAX * 0.9}>
          {count} / {MAX}
        </CharCount>
      </TextAreaWrapper>
    </Modal>
  );
}

export default RejectModal;
