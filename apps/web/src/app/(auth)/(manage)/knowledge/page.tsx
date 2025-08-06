"use client";

import { PlusOutlined, SearchOutlined, StarOutlined } from "@ant-design/icons";
import { Button, Card, Col, Input, message, Row, Select, Tabs } from "antd";
import { Skeleton } from "antd";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { trpc } from "src/server/trpc/api";
import { formatDate } from "src/utils/dayjs";
import styled from "styled-components";


type SortType =
  | "default"
  | "createTime"
  | "department"
  | "creator"
  | "permission";

class KnowledgeBase {
  id!: number;
  name!: string;
  description?: string;
  createTime?: Date;
  coverImage?: string | null;
  updateTime?: Date;
  knowledgeBaseId?: string;
  creator?: {
    name: string;
    department: string;
  }; // 新增发布者信息
  isPublished: boolean | undefined;
  isFavorite?: boolean; // 是否已收藏
  permission?: string;
}

// 智能体页面组件
function KnowledgeBasePage() {
  const router = useRouter();
  const [knowledgeBases, setKnowledgeBases] = useState<KnowledgeBase[]>([]);
  const [activeTab, setActiveTab] = useState("all");

  // 获取智能体列表
  const { data } = trpc.knowledge.getManageableKnowledgeBases.useQuery();

  useEffect(() => {
    if (data) {
      setKnowledgeBases(data.data);
    }
  }, [data]);

  const handleCreateKnowledgeBase = () => {
    // 清除历史步骤信息
    sessionStorage.removeItem("step");
    router.push("/knowledge/newKnowledgeSteps?isNew=true");
  };

  const handleEdit = (id: number, name: string, knowledgeBaseId: string) => {
    router.push(`
      /knowledge/configureKnowledge?remoteId=${knowledgeBaseId}&id=${id}&name=${encodeURIComponent(
  name,
)}
      `);
  };

  const [searchValue, setSearchValue] = useState("");
  const [sortBy, setSortBy] = useState<SortType>("default");

  // 排序选项
  const sortOptions = [
    { label: "默认排序", value: "default" },
    { label: "创建时间排序", value: "createTime" },
    { label: "部门排序", value: "department" },
    { label: "发布者排序", value: "creator" },
    { label: "权限顺序（公开，团队，个人）", value: "permission" },
  ];

  // 处理排序逻辑
  const getSortedKnowledgeBases = (kbs: KnowledgeBase[]) => {
    const sorted = [...kbs];
    switch (sortBy) {
      case "createTime":
        sorted.sort((a, b) => {
          if (!a.createTime || !b.createTime) return 0;
          return (
            new Date(b.createTime).getTime() - new Date(a.createTime).getTime()
          );
        });
        break;
      case "department":
        sorted.sort((a, b) => {
          const deptA = a.creator?.department || "";
          const deptB = b.creator?.department || "";
          return deptA.localeCompare(deptB);
        });
        break;
      case "creator":
        sorted.sort((a, b) => {
          const creatorA = a.creator?.name || "";
          const creatorB = b.creator?.name || "";
          return creatorA.localeCompare(creatorB);
        });
        break;
      case "permission":
        sorted.sort((a, b) => {
          const permissionOrder = {
            public: 1,
            team: 2,
            me: 3,
          };
          const permA = permissionOrder[a.permission || "me"] || 3;
          const permB = permissionOrder[b.permission || "me"] || 3;
          return permA - permB;
        });
        break;
      default:
        break;
    }
    return sorted;
  };

  // 处理搜索和分组逻辑
  const getFilteredKnowledgeBases = () => {
    let filtered = activeTab === "published"
      ? knowledgeBases.filter((kb) => kb.isPublished)
      : knowledgeBases;

    if (searchValue) {
      filtered = filtered.filter((kb) =>
        kb.name.toLowerCase().includes(searchValue.toLowerCase()) ||
        kb.description?.toLowerCase().includes(searchValue.toLowerCase()) ||
        kb.creator?.name.toLowerCase().includes(searchValue.toLowerCase()) ||
        kb.creator?.department.toLowerCase().includes(searchValue.toLowerCase()),
      );
    }

    // 按照权限分组
    const groupedKbs = {
      public: filtered.filter((kb) => kb.permission === "public"),
      team: filtered.filter((kb) => kb.permission === "team"),
      me: filtered.filter((kb) => kb.permission === "me" || !kb.permission),
    };

    // 对每个分组内的数据进行排序
    return {
      public: getSortedKnowledgeBases(groupedKbs.public),
      team: getSortedKnowledgeBases(groupedKbs.team),
      me: getSortedKnowledgeBases(groupedKbs.me),
    };
  };

  // 收藏知识库的 mutation
  const addFavoriteMutation =
    trpc.user.addUserFavoriteKnowledgeBase.useMutation();

  // 取消收藏知识库的 mutation
  const removeFavoriteMutation =
    trpc.user.removeUserFavoriteKnowledgeBase.useMutation();

  // 收藏知识库
  const handleFavorite = async (id: number) => {
    try {
      await addFavoriteMutation.mutateAsync({ knowledgeBaseId: id });
      setKnowledgeBases((prev) =>
        prev.map((kb) => (kb.id === id ? { ...kb, isFavorite: true } : kb)),
      );
      message.success("收藏成功");
    } catch (error) {
      message.error("收藏失败，请稍后再试");
      console.error("Error favoring knowledge base:", error);
    }
  };

  // 取消收藏知识库
  const handleUnfavorite = async (id: number) => {
    try {
      await removeFavoriteMutation.mutateAsync({ knowledgeBaseId: id });
      setKnowledgeBases((prev) =>
        prev.map((kb) => (kb.id === id ? { ...kb, isFavorite: false } : kb)),
      );
      message.success("取消收藏成功");
    } catch (error) {
      message.error("取消收藏失败，请稍后再试");
      console.error("Error unfavorite knowledge base:", error);
    }
  };

  return (
    <PageContainer>
      <HeaderContainer>
        <h2>智能体列表</h2>
        <Button
          type="primary"
          icon={<PlusOutlined />}
          onClick={handleCreateKnowledgeBase}
        >
          创建智能体
        </Button>
      </HeaderContainer>

      <ContentContainer style={{ padding: "20px" }}>
        <TabsAndSearchContainer>
          <Tabs
            activeKey={activeTab}
            onChange={setActiveTab}
            items={[
              { key: "all", label: "全部智能体列表" },
              { key: "published", label: "已发布的智能体列表" },
            ]}
            style={{ marginBottom: 0 }} // 移除 Tabs 的底部边距
          />
          <SearchAndFilterContainer>
            <Select<SortType>
              placeholder="选择排序方式"
              options={sortOptions}
              value={sortBy}
              onChange={(value) => setSortBy(value)}
              style={{
                width: "260px",
                borderRadius: "8px",
              }}
              className="styled-select"
            />
            <StyledSearch
              placeholder="搜索智能体"
              prefix={<SearchOutlined style={{ color: "#595959" }} />}
              value={searchValue}
              onChange={(e) => setSearchValue(e.target.value)}
              allowClear
            />
          </SearchAndFilterContainer>
        </TabsAndSearchContainer>

        {(!data?.data) ? (
        // 加载中骨架屏
          <CardGrid gutter={[24, 24]}>
            {Array.from({ length: 4 }).map((_, idx) => (
              <CardCol key={idx}>
                <StyledCard>
                  <Skeleton
                    avatar
                    active
                    paragraph={{ rows: 3 }}
                    title={{ width: "60%" }}
                  />
                </StyledCard>
              </CardCol>
            ))}
          </CardGrid>
        ) : (
          Object.entries(getFilteredKnowledgeBases()).map(([permission, kbs]) => {
            if (kbs.length === 0) return null;

            const groupTitle = {
              public: "公开智能体",
              team: "团队智能体",
              me: "个人智能体",
            }[permission];

            return (
              <div key={permission}>
                <GroupTitle>{groupTitle}</GroupTitle>
                <CardGrid gutter={[24, 24]}>
                  {kbs.map((kb) => (
                    <CardCol key={kb.id}>
                      <StyledCard
                        bordered={false}
                        onClick={() => {
                          if (kb.name === "智慧报告") {
                            message.info("系统内置智慧报告不可编辑");
                            return;
                          }
                          handleEdit(kb.id, kb.name, kb.knowledgeBaseId ?? "");
                        }}
                      >
                        <CardContent>
                          <TopSection>
                            <ImageWrapper>
                              <CardImage
                                src={kb.coverImage || "/default_agent.jpg"}
                                alt={kb.name}
                                onError={(e) => {
                                  const img = e.target as HTMLImageElement;
                                  img.src = "/default_agent.jpg";
                                }}
                              />
                            </ImageWrapper>
                            <ContentArea>
                              <TitleRow>
                                <Title>{kb.name}</Title>
                                <CollectButton
                                  onClick={(e) => {
                                    e.stopPropagation(); // 阻止点击事件冒泡到卡片
                                    if (kb.isFavorite) {
                                      handleUnfavorite(kb.id); // 取消收藏
                                    } else {
                                      handleFavorite(kb.id); // 收藏
                                    }
                                  }}
                                >
                                  <StarOutlined
                                    style={{
                                      color: kb.isFavorite ? "#FFD700" : "#8C8C8C",
                                    }}
                                  />
                                  {kb.isFavorite ? "已收藏" : "收藏"}
                                </CollectButton>
                              </TitleRow>
                              <Description>
                                {kb.description
                                  ? kb.description.length > 20
                                    ? kb.description.slice(0, 20) + "..."
                                    : kb.description
                                  : "无描述"}
                              </Description>
                            </ContentArea>
                          </TopSection>
                          <BottomSection>
                            <InfoColumn>
                              <span>
                                创建人：
                                {kb.creator?.name
                                  ? kb.creator.name.length > 7
                                    ? kb.creator.name.slice(0, 7) + "..."
                                    : kb.creator.name
                                  : "未知"}
                              </span>
                              <span>
                                权限：
                                {kb.permission === "team"
                                  ? "团队"
                                  : kb.permission === "public"
                                    ? "公开"
                                    : "私有"}
                              </span>
                              <span>
                                部门：
                                {kb.creator?.department
                                  ? kb.creator.department.length > 7
                                    ? kb.creator.department.slice(0, 7) + "..."
                                    : kb.creator.department
                                  : "未知"}
                              </span>
                            </InfoColumn>
                            <InfoColumn>
                              <span>创建时间：{formatDate(kb.createTime)}</span>
                              <span>修改时间：{formatDate(kb.createTime)}</span>
                            </InfoColumn>
                          </BottomSection>
                        </CardContent>
                      </StyledCard>
                    </CardCol>
                  ))}
                </CardGrid>
              </div>
            );
          })
        )}
      </ContentContainer>
    </PageContainer>
  );
}

export default KnowledgeBasePage;

const CardGrid = styled(Row)`
  margin: 0 -12px; // 增加外边距，为更大的间距做准备
`;

const CardCol = styled(Col)`
  padding: 12px; // 增加内边距，使卡片间距变大
  @media (min-width: 1400px) {
    flex: 0 0 25%;
    max-width: 25%; // 4列
  }

  @media (max-width: 1399px) and (min-width: 1100px) {
    flex: 0 0 33.3333%;
    max-width: 33.3333%; // 3列
  }

  @media (max-width: 1099px) and (min-width: 750px) {
    flex: 0 0 50%;
    max-width: 50%; // 2列
  }

  @media (max-width: 749px) {
    flex: 0 0 100%;
    max-width: 100%; // 1列
  }
`;

const StyledCard = styled(Card)`
  border-radius: 12px;
  overflow: hidden;
  transition: transform 0.2s, box-shadow 0.3s; // 增加过渡时间
  border: 1px solid #e8e8e8;
  padding: 12px;
  height: 220px;
  cursor: pointer;

  &:hover {
    transform: translateY(-2px);
    box-shadow: 0 12px 24px rgba(0, 0, 0, 0.2); // 加深阴影颜色和范围
  }
`;

const CardContent = styled.div`
  display: flex;
  flex-direction: column;
  gap: 16px; // 增加间距
  height: 100%; // 占满卡片高度
`;

const TopSection = styled.div`
  display: flex;
  gap: 12px;
  flex: 1; // 让上半部分占据剩余空间
`;

const ImageWrapper = styled.div`
  width: 80px;
  height: 80px;
  border-radius: 8px;
  overflow: hidden;
  flex-shrink: 0;
`;

const CardImage = styled.img`
  width: 100%;
  height: 100%;
  object-fit: cover;
`;

const ContentArea = styled.div`
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 8px;
  min-width: 0; // 防止文本溢出
`;

const BottomSection = styled.div`
  display: flex;
  gap: 12px;
`;

const InfoColumn = styled.div`
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 6px;
  font-size: 12px;
  color: #808080;
`;

const TitleRow = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
`;

const Title = styled.h3`
  font-size: 16px;
  font-weight: 500;
  margin: 0;
  color: #1f1f1f;
`;

const Description = styled.p`
  font-size: 14px;
  color: #595959;
  margin: 0;
  line-height: 1.5;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
  word-break: break-word;
`;

const CollectButton = styled.button`
  background: transparent;
  border: none;
  color: #8c8c8c;
  cursor: pointer;
  display: flex;
  align-items: center;
  gap: 4px;
  padding: 4px 8px;
  border-radius: 4px;

  &:hover {
    background: #f5f5f5;
  }
`;

const TabsAndSearchContainer = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 20px;
`;

const SearchAndFilterContainer = styled.div`
  display: flex;
  gap: 12px;
  align-items: center;
`;

const StyledSearch = styled(Input)`
  width: 240px;
  border-radius: 16px;

  .ant-input {
    background: #f5f5f5;
  }

  &.ant-input-affix-wrapper {
    background: #f5f5f5;
    border: none;

    &:hover,
    &:focus {
      background: #f0f0f0;
    }
  }
`;

const HeaderContainer = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 20px;
  background: white;
  border-bottom: 1px solid #f0f0f0;
`;

const PageContainer = styled.div`
  background: white;
  min-height: 100vh;
`;

const ContentContainer = styled.div`
  padding: 20px;
  background: white;
`;

const GroupTitle = styled.h3`
  font-size: 18px;
  font-weight: 500;
  color: #1F1F1F;
  margin: 24px 0 16px;
  padding-left: 12px;
  border-left: 4px solid #1890ff;
`;
