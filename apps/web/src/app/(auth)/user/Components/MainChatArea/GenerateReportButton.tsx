import React from "react";

interface GenerateReportButtonProps {
  centerLeft: string;
  onClick: () => void;
}

const GenerateReportButton: React.FC<GenerateReportButtonProps> = ({ centerLeft, onClick }) => (
  <div
    style={{
      width: "100%",
      display: "flex",
      justifyContent: "center",
      position: "fixed",
      left: centerLeft,
      transform: "translateX(-50%)",
      bottom: "160px",
      marginBottom: "8px",
      zIndex: 20,
    }}
  >
    <button
      style={{
        borderRadius: 20,
        background: "#4A82EA",
        color: "#fff",
        fontWeight: 500,
        fontSize: 16,
        border: "none",
        padding: "8px 32px",
        boxShadow: "0 2px 8px rgba(74,130,234,0.08)",
        cursor: "pointer",
      }}
      onClick={onClick}
    >
      基于大纲生成报告文档
    </button>
  </div>
);

export default GenerateReportButton;
