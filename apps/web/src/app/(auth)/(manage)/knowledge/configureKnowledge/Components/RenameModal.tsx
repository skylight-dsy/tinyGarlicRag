import { Input,Modal } from "antd";
import React from "react";

interface RenameModalProps {
  visible: boolean;
  value: string;
  onChange: (value: string) => void;
  onOk: () => void;
  onCancel: () => void;
}

const RenameModal: React.FC<RenameModalProps> = ({
  visible,
  value,
  onChange,
  onOk,
  onCancel,
}) => {
  return (
    <Modal
      title="重命名文件"
      open={visible}
      onOk={onOk}
      onCancel={onCancel}
      okText="确认"
      cancelText="取消"
    >
      <Input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder="请输入新的文件名"
      />
    </Modal>
  );
};

export default RenameModal;
