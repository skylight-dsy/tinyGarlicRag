import { Modal } from "antd";
import React from "react";

import { DeleteTarget } from "../types";

interface DeleteConfirmModalProps {
  deleteTarget: DeleteTarget | null;
  onCancel: () => void;
  onConfirm: () => void;
}

export const DeleteConfirmModal: React.FC<DeleteConfirmModalProps> = ({
  deleteTarget,
  onCancel,
  onConfirm,
}) => {
  if (!deleteTarget) return null;

  const getTypeText = () => {
    switch (deleteTarget.type) {
      case "chapter":
        return "章节";
      case "section":
        return "子章节";
      case "subSection":
        return "副标题";
      default:
        return "";
    }
  };

  return (
    <Modal
      open={!!deleteTarget}
      onCancel={onCancel}
      onOk={onConfirm}
      okText="确认"
      cancelText="取消"
      title="确认删除"
    >
      <div>确定要删除该{getTypeText()}吗？删除后不可恢复。</div>
    </Modal>
  );
};
