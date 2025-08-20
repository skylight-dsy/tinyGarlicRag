import { FireOutlined, SearchOutlined, StarOutlined } from "@ant-design/icons";
import { Input, message, Spin, Tag } from "antd";
import { Skeleton } from "antd";
import { useEffect, useState } from "react";
import { useCallback } from "react";
import AgentDetailModal from "src/app/(auth)/user/Components/AgentDetailModal";
import { trpc } from "src/server/trpc/api";
import { KnowledgeBaseData } from "src/server/trpc/route/chat/getAvailableKnowLedge";
import styled from "styled-components";
interface AgentCardProps extends React.HTMLAttributes<HTMLDivElement> {
  agent: KnowledgeBaseData;
  fireCount: number;
  onViewDetails: (agent: KnowledgeBaseData) => void;
  onFavorite: (id: number) => Promise<void>;
  onUnfavorite: (id: number) => Promise<void>;
}


const DEFAULT_AGENT_IMAGE = "/default_agent.jpg"; // 添加默认图片路径

// 计算火把数的辅助函数
function getAgentFireCount(agent: KnowledgeBaseData, sortedAgents: KnowledgeBaseData[]) {
  // 假定favoriteCount为问答数量（如果是别的字段请替换）
  const idx = sortedAgents.findIndex((a) => a.id === agent.id);
  const total = sortedAgents.length;
  if (total === 0) return 1;
  const percent = idx / total;
  if (percent < 0.3) return 3; // 前30%
  if (percent >= 0.7) return 1; // 后30%
  return 2; // 中间40%
}


const AgentCard: React.FC<AgentCardProps> = ({
  agent,
  onClick,
  onViewDetails,
  onFavorite,
  onUnfavorite ,
  fireCount,
}) => {

  return (
    <CardWrapper onClick={onClick}>
      {/* 上部分用 Grid 布局 */}
      <CardContentGrid>
        {/* 左上：图片 */}
        <ImageArea>
          <CardImage
            src={agent.coverImage || DEFAULT_AGENT_IMAGE}
            alt={agent.name}
            onError={(e) => {
              const img = e.target as HTMLImageElement;
              img.src = DEFAULT_AGENT_IMAGE;
            }}
          />
        </ImageArea>

        {/* 右上：标题、描述、收藏 */}
        <ContentArea>
          <TitleRow>
            <CardTitle>{agent.name}</CardTitle>
            <CollectButton
              onClick={(e) => {
                e.stopPropagation();
                if (agent.isFavorite) {
                  onUnfavorite(agent.id);
                } else {
                  onFavorite(agent.id);
                }
              }}
            >
              <StarOutlined style={{ color: agent.isFavorite ? "#FFD700" : "#8C8C8C" }} />
              {agent.isFavorite ? "已收藏" : "收藏"}
            </CollectButton>
          </TitleRow>
          <CardDescription>
            {agent.description
              ? agent.description.length > 30
                ? agent.description.slice(0, 30) + "..."
                : agent.description
              : "无描述"}
          </CardDescription>

        </ContentArea>
        {/* 左下：热度 */}
        <HeatLevel>
          {agent.conversationCount === 0 ? (
            <Tag color="#F05930" style={{ fontSize: 12, padding: "0 8px" }}>NEW</Tag>
          ) : (
            Array.from({ length: fireCount }).map((_, i) => (
              <FireOutlined key={i} style={{ color: "#FF4D4F" }} />
            ))
          )}
        </HeatLevel>



        {/* 右下：创建信息 */}
        <InfoArea>
          <CreatorInfo>
            创建人：{agent.creator.name.length > 5
              ? `${agent.creator.name.slice(0, 5)}...`
              : agent.creator.name}
          </CreatorInfo>
          <DepartmentInfo>
            部门：{agent.creator.department.length > 5
              ? `${agent.creator.department.slice(0, 5)}...`
              : agent.creator.department}
          </DepartmentInfo>
        </InfoArea>
      </CardContentGrid>

      {/* 下部分：查看详情按钮 */}
      <CardBottom>
        <ViewDetailsButton
          onClick={(e) => {
            e.stopPropagation();
            onViewDetails(agent);
          }}
        >
          查看详情
        </ViewDetailsButton>
      </CardBottom>
    </CardWrapper>
  );
};

interface ChatWithAgentContainerProps {
  onKnowledgeBaseClick: (id: number) => void;
}

const ChatWithAgentContainer: React.FC<ChatWithAgentContainerProps> = ({
  onKnowledgeBaseClick,
}) => {
  const [selectedAgent, setSelectedAgent] = useState<KnowledgeBaseData | null>(null);
  const [modalVisible, setModalVisible] = useState(false);
  const [conversationCount, setConversationCount] = useState(0);

  const [knowledgeBases, setKnowledgeBases] = useState<KnowledgeBaseData[]>([]);

  // 获取知识库数据时初始化
  const { data: knowledgeBaseData, isLoading } = trpc.chat.getUserAccessibleKnowledgeBases.useQuery(
    undefined, // 无需传递参数
    {
      onSuccess: (data) => {
        if (data?.data) {
          setKnowledgeBases(data.data);
        }
      },
    },
  );

  const addFavoriteMutation = trpc.user.addUserFavoriteKnowledgeBase.useMutation();
  const removeFavoriteMutation = trpc.user.removeUserFavoriteKnowledgeBase.useMutation();

  const handleFavorite = async (id: number) => {
    try {
      await addFavoriteMutation.mutateAsync({ knowledgeBaseId: id });
      setKnowledgeBases((prev) =>
        prev.map((kb) => (kb.id === id ? { ...kb, isFavorite: true } : kb)),
      );
      message.success("收藏成功");
    } catch (error) {
      message.error("收藏失败，请稍后再试");
    }
  };

  const handleUnfavorite = async (id: number) => {
    try {
      await removeFavoriteMutation.mutateAsync({ knowledgeBaseId: id });
      setKnowledgeBases((prev) =>
        prev.map((kb) => (kb.id === id ? { ...kb, isFavorite: false } : kb)),
      );
      message.success("取消收藏成功");
    } catch (error) {
      message.error("取消收藏失败，请稍后再试");
    }
  };

  // 获取对话列表的 query
  const { data: conversationsData } = trpc.chat.getUserConversationsInKnowledgeBase.useQuery(
    { knowledgeBaseId: selectedAgent?.id || 0 },
    { enabled: !!selectedAgent },
  );

  // 更新对话数量
  useEffect(() => {
    if (conversationsData?.data) {
      setConversationCount(conversationsData.data.length);
    }
  }, [conversationsData]);

  const handleViewDetails = useCallback(async (agent: KnowledgeBaseData) => {
    setSelectedAgent(agent);
    setModalVisible(true);
    // 对话数量会通过 query 自动更新
  }, []);

  const [searchValue, setSearchValue] = useState("");


  // 过滤搜索结果
  const filteredKnowledgeBases = knowledgeBases?.filter((kb) =>
    kb.name.toLowerCase().includes(searchValue.toLowerCase()) ||
    kb.description.toLowerCase().includes(searchValue.toLowerCase()),
  ) || [];

  // 排序，favoriteCount 越大越靠前
  const sortedAgents = [...filteredKnowledgeBases].sort(
    (a, b) => (b.conversationCount || 0) - (a.conversationCount || 0),
  );

  // 热门智能体：会话数大于0，最多6个
  const hotAgents = sortedAgents.filter((a) => (a.conversationCount || 0) > 0).slice(0, 6);

  // 更多智能体：剩下的（不在热门里的），包括会话数为0的
  const hotAgentIds = new Set(hotAgents.map((a) => a.id));
  const moreAgents = sortedAgents.filter((a) => !hotAgentIds.has(a.id));

  // 获取收藏的智能体
  const collectedAgents = filteredKnowledgeBases.filter((kb) => kb.isFavorite);


  if (isLoading) {
    return (
      <Container>
        <Header>
          <Title>和智能体对话</Title>
          <SearchWrapper>
            <StyledInput
              placeholder="搜索智能体"
              prefix={<SearchOutlined style={{ color: "#595959" }} />}
              disabled
            />
          </SearchWrapper>
        </Header>
        <Section>
          <SectionTitle>热门智能体</SectionTitle>
          <CardGrid>
            {Array.from({ length: 6 }).map((_, idx) => (
              <SkeletonCard key={idx}>
                <Skeleton.Avatar active size={80} shape="square" style={{ marginBottom: 12 }} />
                <Skeleton
                  active
                  title={{ width: "60%" }}
                  paragraph={{ rows: 2, width: ["80%", "60%"]}}
                />
                <div style={{ marginTop: 8 }}>
                  <Skeleton.Button active size="small" style={{ width: 100 }} />
                </div>
              </SkeletonCard>
            ))}
          </CardGrid>
        </Section>
        <Section>
          <SectionTitle>收藏的智能体</SectionTitle>
          <CardGrid>
            {Array.from({ length: 3 }).map((_, idx) => (
              <SkeletonCard key={idx}>
                <Skeleton.Avatar active size={80} shape="square" style={{ marginBottom: 12 }} />
                <Skeleton
                  active
                  title={{ width: "60%" }}
                  paragraph={{ rows: 2, width: ["80%", "60%"]}}
                />
                <div style={{ marginTop: 8 }}>
                  <Skeleton.Button active size="small" style={{ width: 100 }} />
                </div>
              </SkeletonCard>
            ))}
          </CardGrid>
        </Section>
        <Section>
          <SectionTitle>更多智能体</SectionTitle>
          <CardGrid>
            {Array.from({ length: 3 }).map((_, idx) => (
              <SkeletonCard key={idx}>
                <Skeleton.Avatar active size={80} shape="square" style={{ marginBottom: 12 }} />
                <Skeleton
                  active
                  title={{ width: "60%" }}
                  paragraph={{ rows: 2, width: ["80%", "60%"]}}
                />
                <div style={{ marginTop: 8 }}>
                  <Skeleton.Button active size="small" style={{ width: 100 }} />
                </div>
              </SkeletonCard>
            ))}
          </CardGrid>
        </Section>
      </Container>
    );
  }

  return (
    <ScrollView>
      <Container>
        <Header>
          <Title>和智能体对话</Title>
          <SearchWrapper>
            <StyledInput
              placeholder="搜索智能体"
              prefix={<SearchOutlined style={{ color: "#595959" }} />}
              value={searchValue}
              onChange={(e) => setSearchValue(e.target.value)}
            />
          </SearchWrapper>
        </Header>

        <Section>
          <SectionTitle>热门智能体</SectionTitle>
          <CardGrid>
            {hotAgents.map((agent) => (
              <AgentCard
                key={agent.id}
                agent={agent}
                fireCount={getAgentFireCount(agent, hotAgents)}
                onClick={() => onKnowledgeBaseClick(agent.id)}
                onViewDetails={handleViewDetails}
                onFavorite={handleFavorite}
                onUnfavorite={handleUnfavorite}
              />
            ))}

          </CardGrid>
        </Section>

        <Section>
          <SectionTitle>收藏的智能体</SectionTitle>
          <CardGrid>
            {collectedAgents.map((agent) => (
              <AgentCard
                key={agent.id}
                agent={agent}
                onClick={() => onKnowledgeBaseClick(agent.id)}
                onViewDetails={handleViewDetails}
                onFavorite={handleFavorite}
                onUnfavorite={handleUnfavorite}
                fireCount={getAgentFireCount(agent, collectedAgents)}
              />
            ))}
          </CardGrid>
        </Section>

        {moreAgents.length !== 0 && (
          <Section>
            <SectionTitle>更多智能体</SectionTitle>
            <CardGrid>
              {moreAgents.map((agent) => (
                <AgentCard
                  key={agent.id}
                  agent={agent}
                  onClick={() => onKnowledgeBaseClick(agent.id)}
                  onViewDetails={handleViewDetails}
                  onFavorite={handleFavorite}
                  onUnfavorite={handleUnfavorite}
                  fireCount={getAgentFireCount(agent, moreAgents)}
                />
              ))}
            </CardGrid>
          </Section>
        )}

        <AgentDetailModal
          visible={modalVisible}
          agent={selectedAgent}
          conversationCount={conversationCount}
          onClose={() => {
            setModalVisible(false);
            setSelectedAgent(null);
          }}
          onStartChat={() => {
            if (selectedAgent) {
              onKnowledgeBaseClick(selectedAgent.id);
              setModalVisible(false);
            }
          }}
        />
      </Container>
    </ScrollView>
  );
};

const ScrollView = styled.div`
  height: 100%;
  overflow: auto;
`;

const CreatorInfo = styled.div`
  font-size: 12px;
  color: #8c8c8c;
`;

const DepartmentInfo = styled.div`
  font-size: 12px;
  color: #8c8c8c;
`;

// Styled Components
const CardWrapper = styled.div`
  border: 1px solid #E8E8E8;
  border-radius: 12px;
  background: white;
  overflow: hidden;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  transition: transform 0.2s, box-shadow 0.2s;
  width: 100%;  // 确保卡片占满网格单元格
  min-width: 360px; // 设置最小宽度
  cursor: pointer;

  &:hover {
    transform: translateY(-2px);
    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
  }
`;

const CardContentGrid = styled.div`
  display: grid;
  grid-template-columns: 80px 1fr;
  grid-template-rows: auto auto;
  gap: 12px;
  padding: 16px;
  width: 100%;
`;

const ImageArea = styled.div`
  grid-column: 1;
  grid-row: 1;
  width: 80px;
  height: 80px;
  border-radius: 8px;
  overflow: hidden;
`;

const CardImage = styled.img`
  width: 100%;
  height: 100%;
  object-fit: cover;
`;


const InfoArea = styled.div`
  grid-column: 2;
  grid-row: 2;
  display: flex;
  gap: 16px;
  align-items: center;
`;

const TitleRow = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
`;

const CardTitle = styled.h3`
  font-size: 14px;
  font-weight: 500;
  margin: 0;
  color: #1F1F1F;
`;

const CardDescription = styled.p`
  font-size: 12px;
  color: #595959;
  margin: 0;
  line-height: 1.5;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
  word-break: break-word;
`;

const ContentArea = styled.div`
  grid-column: 2;
  grid-row: 1;
  display: flex;
  flex-direction: column;
  gap: 8px;
`;

const HeatLevel = styled.div`
  grid-column: 1;
  grid-row: 2;
  display: flex;
  gap: 2px;
  align-items: center;
`;

const CardBottom = styled.div`
  padding: 0 16px 16px;
  display: flex;
  justify-content: flex-end;
`;

const ViewDetailsButton = styled.button`
  background: rgba(24, 144, 255, 0.1); // 淡蓝色背景
  border: none;
  color: #1890FF;
  cursor: pointer;
  padding: 4px 12px;
  font-size: 12px;
  border-radius: 12px; // 圆角
  transition: background-color 0.2s;

  &:hover {
    background: rgba(24, 144, 255, 0.2); // 悬停时背景色稍深
  }
`;

const CollectButton = styled.button`
  background: transparent;
  border: none;
  color: #8C8C8C;
  cursor: pointer;
  display: flex;
  align-items: center;
  gap: 4px;
  padding: 4px 8px;
  border-radius: 4px;

  &:hover {
    background: #F5F5F5;
  }
`;

const Container = styled.div`
  padding: 24px;
  max-width: 1200px;
  margin: 0 auto;
  width: 100%;
`;

const Header = styled.div`
  display: flex;
  justify-content: space-between; // 让标题和搜索框分别在两端
  align-items: center; // 垂直居中对齐
  margin-bottom: 32px;
`;

const Title = styled.h1`
  font-size: 24px;
  font-weight: 500;
  margin: 0; // 移除默认margin
`;

const SearchWrapper = styled.div`
  width: 240px; // 设置搜索框宽度更小
`;

const StyledInput = styled(Input)`
  background: #F5F5F5; // 浅灰色背景
  border: none; // 移除边框
  border-radius: 16px;


  &:hover,
  &:focus-within {
    background: #F0F0F0; // 悬停时稍微深一点的背景色
    box-shadow: none; // 移除 antd 默认的蓝色聚焦阴影
  }
`;

const Section = styled.div`
  margin-bottom: 32px;
`;

const SectionTitle = styled.h2`
  font-size: 18px;
  font-weight: 500;
  margin-bottom: 16px;
`;

const CardGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(360px, 1fr)); // 设置最小宽度为360px
  gap: 24px;
  width: 100%;
`;


const SkeletonCard = styled.div`
  border: 1px solid #E8E8E8;
  border-radius: 12px;
  background: white;
  padding: 16px;
  min-width: 360px;
  min-height: 180px;
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  gap: 12px;
`;


export default ChatWithAgentContainer;
