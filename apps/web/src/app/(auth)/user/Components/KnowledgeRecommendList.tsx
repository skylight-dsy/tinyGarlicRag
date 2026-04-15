import { StarOutlined } from "@ant-design/icons";
import { Avatar, Button, Card, Image, List, message,Skeleton, Space, Typography } from "antd";
import React, { useState } from "react";
import AgentDetailModal from "src/app/(auth)/user/Components/AgentDetailModal";
import { DEFAULT_BACKGROUND_COLOR } from "src/app/clientLayout";
import TinyGarlicIcon from "src/icons/tinyGarlicIcon";
import { trpc } from "src/server/trpc/api";
import { SanitizedKnowledgeBase } from "src/server/trpc/route/user/getRecommendKnowledge";
import { KnowledgeBase } from "src/types/knowledgeBase";
import { formatDate } from "src/utils/dayjs";
import { default_knowledge_cover_png } from "src/utils/fetchUrls";
import styled from "styled-components";

const { Text } = Typography;

// 扩展类型定义，添加 `key` 字段
export interface ExtendedKnowledgeBase extends SanitizedKnowledgeBase {
  key: string | number;
}

interface KnowledgeBaseListProps {
  data: SanitizedKnowledgeBase[];
  isLoading: boolean; // 加载状态
  onViewDetails: (id: number) => void;
  activeKnowledgeBase: KnowledgeBase | null;
  handleKnowledgeBaseClick: (id: number) => void | undefined;
  onConversationChange: (id: number) => void;
  setIsKnowledgeSearch: (isSearch: boolean) => void
  recommendedText: string | null
}

const KnowledgeBaseList: React.FC<KnowledgeBaseListProps> = ({
  data,
  isLoading,
  onViewDetails,
  activeKnowledgeBase,
  handleKnowledgeBaseClick,
  onConversationChange,
  setIsKnowledgeSearch,
  recommendedText,
}) => {
  const [modalVisible, setModalVisible] = useState(false);
  const [favoriteOverrides, setFavoriteOverrides] = useState<Map<number, boolean>>(new Map());

  const addFavoriteMutation = trpc.user.addUserFavoriteKnowledgeBase.useMutation();
  const removeFavoriteMutation = trpc.user.removeUserFavoriteKnowledgeBase.useMutation();

  const getIsFavorite = (item: SanitizedKnowledgeBase) =>
    favoriteOverrides.has(item.id) ? favoriteOverrides.get(item.id)! : item.isFavorite;

  const handleFavoriteToggle = async (e: React.MouseEvent, item: SanitizedKnowledgeBase) => {
    e.stopPropagation();
    const currentFavorite = getIsFavorite(item);
    try {
      if (currentFavorite) {
        await removeFavoriteMutation.mutateAsync({ knowledgeBaseId: item.id });
        setFavoriteOverrides((prev) => new Map(prev).set(item.id, false));
        message.success("取消收藏成功");
      } else {
        await addFavoriteMutation.mutateAsync({ knowledgeBaseId: item.id });
        setFavoriteOverrides((prev) => new Map(prev).set(item.id, true));
        message.success("收藏成功");
      }
    } catch {
      message.error(currentFavorite ? "取消收藏失败，请稍后再试" : "收藏失败，请稍后再试");
    }
  };

  // 转换为普通对象并添加 `key` 字段
  const transformedData: ExtendedKnowledgeBase[] = data.map((kb) => ({
    ...kb,
    key: kb.id, // 使用 `id` 作为 `key`
  }));

  return (
    <ListContainer>
      <RecommendedContainer>
        <UserMessageCard
          style={{
            marginRight: "10px",
            fontSize: "16px",
          }}
        >
          {recommendedText}
        </UserMessageCard>
      </RecommendedContainer>
      <div>
        <Avatar
          style={{
            marginRight: "10px",
            background: "transparent",
          }}
          icon={<TinyGarlicIcon />}
        />
        <span style={{ fontWeight: "700" }}>可能相关的智能体</span>
      </div>
      <StyledList
        itemLayout="vertical"
        dataSource={isLoading ? Array(3).fill({}) : transformedData} // 如果加载中，显示 3 个骨架屏
        renderItem={(item: any, index) =>
          isLoading ? (
            <SkeletonContainer key={index}>
              <Skeleton.Avatar active size="large" />
              <Skeleton active title paragraph={{ rows: 2 }} />
            </SkeletonContainer>
          ) : (
            <>
              <StyledListItem onClick={() => {
                handleKnowledgeBaseClick(item.id);
                setIsKnowledgeSearch(false);
              } }
              >
                <List.Item.Meta
                  style={{ paddingLeft: "1rem" }}
                  avatar={(
                    <Image
                      src={item.coverImage || default_knowledge_cover_png} // 如果没有封面图片，使用默认图片
                      alt="知识库封面"
                      width={70}
                      height={70}
                      style={{ borderRadius: "8px" }}
                      preview={false}
                    />
                  )}
                  title={(
                    <Space>
                      <Text strong>{item.name}</Text>
                      <FavoriteIcon
                        isFavorite={getIsFavorite(item)}
                        onClick={(e) => handleFavoriteToggle(e, item)}
                      >
                        <StarOutlined />
                      </FavoriteIcon>
                    </Space>
                  )}
                  description={<Description>{item.description || "暂无描述"}</Description>}
                />
                <Footer style={{ paddingLeft: "1rem" }}>
                  <Text type="secondary">创建人: {item.username}</Text>
                  <Text type="secondary">
                    创建时间: {formatDate(item.createTime)}
                  </Text>
                  <Button
                    type="link"
                    onClick={(e) => {
                      e.stopPropagation();
                      onViewDetails(item.id);
                      setModalVisible(true);
                    }}
                    style={{ marginLeft: "auto" }}
                  >
                    查看详情
                  </Button>
                </Footer>
              </StyledListItem>
            </>
          )
        }
        locale={{
          emptyText: (
            <div style={{ textAlign: "center", color: "#999", fontSize: 18, padding: "48px 0" }}>
              暂无匹配的智能体
            </div>
          ),
        }}
      />
      <AgentDetailModal
        visible={modalVisible}
        agent={activeKnowledgeBase}
        conversationCount={activeKnowledgeBase?.conversations.length ?? 0}
        onClose={() => {
          setModalVisible(false);
        }}
        onStartChat={(id) => {
          handleKnowledgeBaseClick(id);
          onConversationChange(id);
          setModalVisible(false);
          setIsKnowledgeSearch(false);
        }}
      />
    </ListContainer>
  );
};

export default KnowledgeBaseList;

// Styled Components
const ListContainer = styled.div`
  width: 95%;
  max-width: 800px;
  position: relative;
  margin: 0 auto !important;
  top: 20px;
  min-height: 510px;
  padding-bottom: 180px;
`;

const StyledList = styled(List)`
  border-radius: 8px;
  padding: 16px;
  position: relative;
  top: "-30px";
  left: "35px";
`;

const StyledListItem = styled(List.Item)`
  padding: 16px;
  background-color: #ffffff;
  border: 1px solid #e6e6e6 !important;
  border-bottom: 1px solid #e6e6e6  !important;
  border-radius: 8px;
  margin-bottom: 8px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.05);
`;

const SkeletonContainer = styled.div`
  display: flex;
  align-items: center;
  gap: 16px;
  padding: 16px;
  background-color: #ffffff;
  border-radius: 8px;
  margin-bottom: 20px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.05);
  border-bottom: 1px solid #e6e6e6  !important;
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

const UserMessageCard = styled(Card)`
  background: ${DEFAULT_BACKGROUND_COLOR} !important;
  box-shadow: none !important; /* 移除阴影 */
  border: none !important; /* 去除边框 */
  & > .ant-card-body {
    padding: 12px !important;
    & > p {
      margin-block-end: 0px;
    }
  }
`;

const RecommendedContainer = styled.div`
  display: flex;
  justify-content: flex-end;
  margin-bottom: 16px;
`;
