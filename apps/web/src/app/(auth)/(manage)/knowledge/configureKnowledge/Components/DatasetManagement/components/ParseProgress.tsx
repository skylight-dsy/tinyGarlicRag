// components/ParseProgress.tsx
import { SmileOutlined } from "@ant-design/icons";
import { Progress } from "antd";
import React from "react";

interface ParseProgressProps {
  parsed: number;
  unparsed: number;
  parseProgress: number;
}

export const ParseProgress: React.FC<ParseProgressProps> = ({
  parsed,
  unparsed,
  parseProgress,
}) => {
  return (
    <div style={{ marginBottom: "16px", display: "flex", alignItems: "center" }}>
      <SmileOutlined style={{ fontSize: "20px", marginRight: "8px", color: "#faad14" }} />
      <span style={{ marginRight: "16px" }}>解析成功之后才能问答哦</span>
      <span style={{ marginRight: "8px", color: "#666" }}>
        已解析 {parsed} 个 / 未解析 {unparsed} 个
      </span>
      <Progress
        percent={parseProgress}
        size="small"
        style={{ width: "200px" }}
        status={parseProgress === 100 ? "success" : "active"}
      />
    </div>
  );
};
