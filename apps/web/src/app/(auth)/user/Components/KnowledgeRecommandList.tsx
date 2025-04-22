import { StarFilled,StarOutlined } from "@ant-design/icons";
import { Avatar, Button, List, Space, Typography } from "antd";
import React from "react";
import { SanitizedKnowledgeBase } from "src/server/trpc/route/user/getRecommandKnowledge";
import styled from "styled-components";

const { Text } = Typography;

// 扩展类型定义，添加 `key` 字段
export interface ExtendedKnowledgeBase extends SanitizedKnowledgeBase {
  key: string | number;
}

interface KnowledgeBaseListProps {
  data: SanitizedKnowledgeBase[];
  onViewDetails: (id: number) => void;
  onToggleFavorite: (id: number) => void;
}



const KnowledgeBaseList: React.FC<KnowledgeBaseListProps> = ({
  data,
  onViewDetails,
  onToggleFavorite,
}) => {
  // 转换为普通对象并添加 `key` 字段
  const transformedData: ExtendedKnowledgeBase[] = data.map((kb) => ({
    ...kb,
    key: kb.id, // 使用 `id` 作为 `key`
  }));

  return (
    <StyledList
      itemLayout="vertical"
      dataSource={transformedData}
      renderItem={(item: any) => (
        <StyledListItem>
          <List.Item.Meta
            avatar={<StyledAvatar>{item.name.charAt(0)}</StyledAvatar>}
            title={(
              <Space>
                <Text strong>{item.name}</Text>
                <FavoriteIcon
                  onClick={() => onToggleFavorite(item.id)}
                  isFavorite={false} // 替换为实际的收藏逻辑
                >
                  <StarOutlined />
                </FavoriteIcon>
              </Space>
            )}
            description={<Description>{item.description || "暂无描述"}</Description>}
          />
          <Footer>
            <Text type="secondary">创建人: 用户 {item.userId}</Text>
            <Text type="secondary">
              创建时间: {item.createTime?.toLocaleDateString() || "未知"}
            </Text>
            <Button
              type="link"
              onClick={() => onViewDetails(item.id)}
              style={{ marginLeft: "auto" }}
            >
              查看详情
            </Button>
          </Footer>
        </StyledListItem>
      )}
    />
  );
};

export default KnowledgeBaseList;

// Styled Components
const StyledList = styled(List)`
  background-color: #f9f9f9;
  border-radius: 8px;
  padding: 16px;
  width:95%;
  max-width:800px;
`;

const StyledListItem = styled(List.Item)`
  padding: 16px;
  background-color: #ffffff;
  border: 1px solid #e6e6e6;
  border-radius: 8px;
  margin-bottom: 16px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.05);
`;

const StyledAvatar = styled(Avatar)`
  background-color: #4a82ea;
  color: #ffffff;
  font-size: 18px;
  font-weight: bold;
`;

const FavoriteIcon = styled.span<{ isFavorite: boolean }>`
  cursor: pointer;
  color: ${(props) => (props.isFavorite ? "#faad14" : "#bfbfbf")};
  transition: color 0.3s;

  &:hover {
    color: #faad14;
  }
`;

const Description = styled(Text)`
  display: block;
  margin-top: 8px;
  color: #595959;
`;

const Footer = styled.div`
  display: flex;
  align-items: center;
  margin-top: 16px;

  & > span {
    margin-right: 16px;
  }
`;
