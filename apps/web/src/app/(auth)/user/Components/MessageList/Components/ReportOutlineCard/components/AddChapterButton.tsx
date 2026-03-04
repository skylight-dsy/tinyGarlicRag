import { PlusOutlined } from "@ant-design/icons";
import { Button } from "antd";
import React from "react";

interface AddChapterButtonProps {
  onClick: () => void;
}

export const AddChapterButton: React.FC<AddChapterButtonProps> = ({ onClick }) => {
  return (
    <div
      style={{
        background: "#fff",
        borderRadius: 16,
        border: "1px solid #eee",
        margin: "16px 0 0 0",
        padding: "8px 24px",
        display: "flex",
        alignItems: "center",
        boxShadow: "0 1px 4px rgba(0,0,0,0.03)",
        width: "100%",
        maxWidth: 900,
      }}
    >
      <Button
        type="link"
        icon={<PlusOutlined />}
        onClick={onClick}
        style={{
          fontSize: 15,
          color: "#1677ff",
          paddingLeft: 0,
        }}
      >
        添加章节
      </Button>
    </div>
  );
};
