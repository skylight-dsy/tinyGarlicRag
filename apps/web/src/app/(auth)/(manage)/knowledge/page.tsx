"use client";

import { PlusOutlined, SearchOutlined, StarOutlined } from "@ant-design/icons";
import { Button, Card, Col, Input, message, Row, Select, Skeleton, Tabs } from "antd";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { trpc } from "src/server/trpc/api";
import { formatDate } from "src/utils/dayjs";
import { default_agent_jpg } from "src/utils/fetchUrls";
import styled from "styled-components";

import EllipsisText from "./configureKnowledge/Components/EllipsisText";

type SortType = "default" | "createTime" | "department" | "creator" | "permission";

class KnowledgeBase {
  id!: number;
  name!: string;
  description?: string;
  createTime?: Date;
  // coverImage?: string | null; // 首屏不带图片
  updateTime?: Date;
  knowledgeBaseId?: string;
  creator?: {
    name: string;
    department: string;
  };
  isPublished: boolean | undefined;
  isFavorite?: boolean;
  permission?: string;
}

function KnowledgeBasePage() {
  const router = useRouter();
  const [knowledgeBases, setKnowledgeBases] = useState<KnowledgeBase[]>([]);
  const [activeTab, setActiveTab] = useState("all");
  const [imageMap, setImageMap] = useState<Record<number, string>>({}); // id->coverImage
  const [loadingImages, setLoadingImages] = useState<Record<number, boolean>>({});

  const utils = trpc.useUtils();
  // 获取智能体列表
  const { data, isLoading } = trpc.knowledge.getManageableKnowledgeBases.useQuery();
  // 首屏加载基础信息
  useEffect(() => {
    if (data) {
    // 修正 creator.department 类型
      const processed = data.data.map((kb) => ({
        ...kb,
        creator: {
          ...kb.creator,
          department: typeof kb.creator.department === "string"
            ? kb.creator.department
            : (kb.creator.department?.name || "未知"),
        },
      }));
      setKnowledgeBases(processed);
      // ...图片逻辑不变
      Promise.all(
        processed.map(async (kb) => {
          try {
            const res = await utils.knowledge.getKnowledgeBaseCoverImage.fetch({ id: kb.id });
            return { id: kb.id, coverImage: res?.coverImage || "" };
          } catch {
            return { id: kb.id, coverImage: "" };
          }
        }),
      ).then((list) => {
        const imgMap: Record<number, string> = {};
        list.forEach(({ id, coverImage }) => {
          if (coverImage) imgMap[id] = coverImage;
        });
        setImageMap(imgMap);
      });
    }
  }, [data]);

  const handleCreateKnowledgeBase = () => {
    sessionStorage.removeItem("step");
    router.push("/knowledge/newKnowledgeSteps?isNew=true");
  };

  const handleEdit = (id: number, name: string, knowledgeBaseId: string) => {
    router.push(
      `/knowledge/configureKnowledge?remoteId=${knowledgeBaseId}&id=${id}&name=${encodeURIComponent(name)}`,
    );
  };

  const [searchValue, setSearchValue] = useState("");
  const [sortBy, setSortBy] = useState<SortType>("default");

  const sortOptions = [
    { label: "默认排序", value: "default" },
    { label: "创建时间排序", value: "createTime" },
    { label: "部门排序", value: "department" },
    { label: "发布者排序", value: "creator" },
    { label: "权限顺序（公开，团队，个人）", value: "permission" },
  ];

  const getSortedKnowledgeBases = (kbs: KnowledgeBase[]) => {
    const sorted = [...kbs];
    switch (sortBy) {
      case "createTime":
        sorted.sort((a, b) => {
          if (!a.createTime || !b.createTime) return 0;
          return new Date(b.createTime).getTime() - new Date(a.createTime).getTime();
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

    const groupedKbs = {
      public: filtered.filter((kb) => kb.permission === "public"),
      team: filtered.filter((kb) => kb.permission === "team"),
      me: filtered.filter((kb) => kb.permission === "me" || !kb.permission),
    };

    return {
      public: getSortedKnowledgeBases(groupedKbs.public),
      team: getSortedKnowledgeBases(groupedKbs.team),
      me: getSortedKnowledgeBases(groupedKbs.me),
    };
  };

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
      console.error("Error favoring knowledge base:", error);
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
            style={{ marginBottom: 0 }}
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

        {/* 骨架屏加载动画 */}
        {isLoading || !data ? (
          <Row gutter={[24, 24]}>
            {Array.from({ length: 8 }).map((_, idx) => (
              <Col key={idx} xs={24} sm={12} md={8} lg={6}>
                <Card style={{ height: 220 }}>
                  <div style={{ display: "flex", gap: 12 }}>
                    <Skeleton.Avatar active size={80} shape="square" />
                    <div style={{ flex: 1 }}>
                      <Skeleton title={false} paragraph={{ rows: 2, width: ["60%", "80%"]}} active />
                    </div>
                  </div>
                  <div style={{ marginTop: 16 }}>
                    <Skeleton paragraph={{ rows: 1, width: "40%" }} title={false} active />
                  </div>
                </Card>
              </Col>
            ))}
          </Row>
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
                                src={imageMap[kb.id] || default_agent_jpg}
                                alt={kb.name}
                                onError={(e) => {
                                  const img = e.target as HTMLImageElement;
                                  img.src = default_agent_jpg;
                                }}
                              />
                            </ImageWrapper>
                            <ContentArea>
                              <TitleRow>
                                <Title>{kb.name}</Title>
                                <CollectButton
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    if (kb.isFavorite) {
                                      handleUnfavorite(kb.id);
                                    } else {
                                      handleFavorite(kb.id);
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
                                <EllipsisText text={kb.description} length={20} />
                              </Description>
                            </ContentArea>
                          </TopSection>
                          <BottomSection>
                            <InfoColumn>
                              <span>
                                创建人：
                                <EllipsisText text={kb.creator?.name || "未知"} length={7} />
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
                                <EllipsisText text={kb.creator?.department || "未知"} length={7} />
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

// Styled components 保持不变（你的原有样式即可）
const CardGrid = styled(Row)`
  margin: 0 -12px;
`;
const CardCol = styled(Col)`
  padding: 12px;
  @media (min-width: 1400px) {
    flex: 0 0 25%;
    max-width: 25%;
  }
  @media (max-width: 1399px) and (min-width: 1100px) {
    flex: 0 0 33.3333%;
    max-width: 33.3333%;
  }
  @media (max-width: 1099px) and (min-width: 750px) {
    flex: 0 0 50%;
    max-width: 50%;
  }
  @media (max-width: 749px) {
    flex: 0 0 100%;
    max-width: 100%;
  }
`;
const StyledCard = styled(Card)`
  border-radius: 12px;
  overflow: hidden;
  transition: transform 0.2s, box-shadow 0.3s;
  border: 1px solid #e8e8e8;
  padding: 12px;
  height: 220px;
  cursor: pointer;
  &:hover {
    transform: translateY(-2px);
    box-shadow: 0 12px 24px rgba(0, 0, 0, 0.2);
  }
`;
const CardContent = styled.div`
  display: flex;
  flex-direction: column;
  gap: 16px;
  height: 100%;
`;
const TopSection = styled.div`
  display: flex;
  gap: 12px;
  flex: 1;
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
  min-width: 0;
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
