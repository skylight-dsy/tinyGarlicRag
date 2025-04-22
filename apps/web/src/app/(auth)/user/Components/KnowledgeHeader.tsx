import { Button, Image, Space, Typography } from "antd";
import React from "react";

const { Title, Text } = Typography;

interface KnowledgeBaseHeaderProps {
  knowledgeBaseName: string;
  knowledgeBaseDescription: string;
  knowledgeBaseCover: string; // Base64 格式的图片，或空字符串
  onViewDetails: () => void;
}

const KnowledgeBaseHeader: React.FC<KnowledgeBaseHeaderProps> = ({
  knowledgeBaseName,
  knowledgeBaseDescription,
  knowledgeBaseCover,
  onViewDetails,
}) => {
  // 如果图片为空字符串，则使用默认图片
  const coverImageSrc = knowledgeBaseCover || "/knowledgeCover.png";

  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        padding: "16px 24px",
        borderBottom: "1px solid rgba(217, 217, 217, 1)",
        background: "#fff",
        position: "fixed",
        top: "64px",
        zIndex: 1000,
        width: "100%",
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
      <div style={{ flex: 1,marginLeft:"2rem" }}>
        <Space direction="vertical" size={4}>
          <Title level={5} style={{ margin: 0 }}>
            {knowledgeBaseName}
          </Title>
          <Text type="secondary" style={{ fontSize: "12px" }}>
            {knowledgeBaseDescription}
          </Text>
        </Space>
        <Button type="link" onClick={onViewDetails} style={{ padding: 0, marginTop: "8px",marginLeft:"1.5rem" }}>
          查看智能体详情
        </Button>
      </div>
    </div>
  );
};

export default KnowledgeBaseHeader;
