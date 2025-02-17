import React from "react";

interface SectionWrapperProps {
  children: React.ReactNode;
}

const SectionWrapper: React.FC<SectionWrapperProps> = ({ children }) => {
  return (
    <div
      style={{
        background: "#F5F7FA",
        padding: "16px 24px",
        borderRadius: "8px",
        margin: "16px",
        boxShadow: "0 2px 8px rgba(0, 0, 0, 0.1)",
      }}
    >
      {children}
    </div>
  );
};

export default SectionWrapper;
