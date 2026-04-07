import { Button, Image, Space, Typography } from "antd";
import React from "react";
import { useIsMobile } from "src/app/(auth)/user/Hooks/useIsMobile";

const { Title } = Typography;

interface KnowledgeBaseHeaderProps {
  knowledgeBaseName: string;
  knowledgeBaseCover: string;
  onViewDetails: () => void;
  // ✅ 新增
  isSidebarCollapsed: boolean;
  sidebarWidth: number;
}

const COLLAPSED_WIDTH = 80;

const KnowledgeBaseHeader: React.FC<KnowledgeBaseHeaderProps> = ({
  knowledgeBaseName,
  knowledgeBaseCover,
  onViewDetails,
  // ✅ 新增
  isSidebarCollapsed,
  sidebarWidth,
}) => {
  const isMobile = useIsMobile();
  const coverImageSrc = knowledgeBaseCover || "/knowledgeCover.png";

  if (isMobile) return null;

  // ✅ 动态计算 left
  const leftOffset = isSidebarCollapsed ? COLLAPSED_WIDTH : sidebarWidth;

  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        padding: "16px 24px",
        borderRight: "1px solid rgba(217, 217, 217, 1)",
        borderBottom: "1px solid rgba(217, 217, 217, 1)",
        background: "#fff",
        position: "fixed",
        top: "64px",
        // ✅ 动态 left
        left: leftOffset,
        width: "250px",
        height: "calc(11.14rem - 64px)",
        transition: "left 0.2s",
        zIndex: 9,
      }}
    >
      {/* 左侧封面图片 */}
      <Image
        src={coverImageSrc}
        alt="知识库封面"
        width={70}
        height={70}
        style={{ borderRadius: "8px", marginRight: "16px" }}
        preview={false}
      />

      {/* 右侧内容 */}
      <div style={{ flex: 1, marginLeft: "2rem", width: "100%" }}>
        <Space direction="vertical">
          <Title level={5} style={{ margin: 0 }}>
            {knowledgeBaseName}
          </Title>
          <Button type="link" onClick={onViewDetails} style={{ padding: 0, marginTop: "8px" }}>
            查看智能体详情
          </Button>
        </Space>
      </div>
    </div>
  );
};

export default KnowledgeBaseHeader;
