"use client";

import { PlusOutlined, SearchOutlined } from "@ant-design/icons";
import { Card, Col, Input, Row, Select, Skeleton, Statistic, Tabs } from "antd";
import { useRouter } from "next/navigation";
import React, { useState } from "react";
import EllipsisText from "src/app/(auth)/(manage)/knowledge/configureKnowledge/Components/EllipsisText";
import PageWrapper from "src/app/(auth)/(manage)/manage/admin/Components/PageWrapper";
import { DEFAULT_PRIMARY_COLOR } from "src/app/clientLayout";
import { trpc } from "src/server/trpc/api";
import { formatDate } from "src/utils/dayjs";
import styled from "styled-components";

type SortType = "usage" | "name";

const ModelManagement: React.FC = () => {
  const router = useRouter();
  const [searchKeyword, setSearchKeyword] = useState("");
  const [activeTab, setActiveTab] = useState("all");
  const [sortBy, setSortBy] = useState<SortType>("usage");
  const [selectedTags, setSelectedTags] = useState<string[]>([]);

  const { data: modelsData, isLoading } = trpc.manage.getModels.useQuery();
  const { data: usageSummaryData } = trpc.manage.getModelsUsageSummary.useQuery({ days: 7 });
  const models = modelsData?.data || [];

  const weeklyTotalUsage = usageSummaryData?.data.totalTokenUsage ?? 0;
  const activeModels = models.filter((model) => model.status === "使用中").length;
  const errorModels = models.filter((model) => model.status === "异常").length;
  const stoppedModels = models.filter((model) => model.status === "停用").length;
  const totalModels = models.length;

  const allTags = Array.from(new Set(models.flatMap((model) => model.tags?.map((tag) => tag.tagName) || [])));

  const sortOptions = [
    { label: "按使用量排序", value: "usage" },
    { label: "按名称排序", value: "name" },
  ];

  const getFilteredModels = () => {
    let filtered = models;

    if (activeTab === "active") {
      filtered = filtered.filter((model) => model.status === "使用中");
    } else if (activeTab === "error") {
      filtered = filtered.filter((model) => model.status === "异常");
    } else if (activeTab === "stopped") {
      filtered = filtered.filter((model) => model.status === "停用");
    }

    if (searchKeyword) {
      filtered = filtered.filter((model) =>
        model.modelName.toLowerCase().includes(searchKeyword.toLowerCase()) ||
        model.modelSupply.name.toLowerCase().includes(searchKeyword.toLowerCase()) ||
        model.desc?.toLowerCase().includes(searchKeyword.toLowerCase()),
      );
    }

    if (selectedTags.length > 0) {
      filtered = filtered.filter((model) =>
        selectedTags.some((tag) => model.tags?.some((modelTag) => modelTag.tagName === tag)),
      );
    }

    return [...filtered].sort((a, b) => {
      if (sortBy === "usage") {
        return b.tokenUsage - a.tokenUsage;
      } else {
        return a.name.localeCompare(b.name);
      }
    });
  };

  const filteredModels = getFilteredModels();

  const getStatusColor = (status: string) => {
    switch (status) {
      case "使用中": return "#52c41a";
      case "异常": return "#ff4d4f";
      case "停用": return "#d9d9d9";
      default: return "#1890ff";
    }
  };

  const calculateUsedTime = (createTime: Date) => {
    const now = new Date();
    const created = new Date(createTime);
    const diffTime = Math.abs(now.getTime() - created.getTime());
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return `${diffDays}天`;
  };

  return (
    <PageWrapper
      title="大模型列表"
      rightButton={{
        content: "新增大模型",
        icon: <PlusOutlined />,
        onClick: () => router.push("/manage/admin/modelManagement/create"),
      }}
    >
      {/* 统计卡片 */}
      <Row gutter={[24, 24]} style={{ marginBottom: 32 }}>
        <Col xs={24} sm={12} md={6}>
          <StatsCard>
            <Statistic
              title="近7日总用量"
              value={(weeklyTotalUsage / 10000).toFixed(1)}
              suffix="万tokens"
              valueStyle={{ color: DEFAULT_PRIMARY_COLOR, fontSize: 24, fontWeight: 400 }}
            />
          </StatsCard>
        </Col>
        <Col xs={24} sm={12} md={6}>
          <StatsCard>
            <Statistic
              title="活跃模型数"
              value={activeModels}
              valueStyle={{ color: DEFAULT_PRIMARY_COLOR, fontSize: 24, fontWeight: 400 }}
            />
          </StatsCard>
        </Col>
        <Col xs={24} sm={12} md={6}>
          <StatsCard>
            <Statistic
              title="异常模型数"
              value={errorModels}
              valueStyle={{ color: DEFAULT_PRIMARY_COLOR, fontSize: 24, fontWeight: 400 }}
            />
          </StatsCard>
        </Col>
        <Col xs={24} sm={12} md={6}>
          <StatsCard>
            <Statistic
              title="模型总数"
              value={totalModels}
              valueStyle={{ color: DEFAULT_PRIMARY_COLOR, fontSize: 24, fontWeight: 400 }}
            />
          </StatsCard>
        </Col>
      </Row>

      {/* Tabs + 搜索筛选 */}
      <TabsAndSearchContainer>
        <Tabs
          activeKey={activeTab}
          onChange={setActiveTab}
          items={[
            { key: "all", label: `全部 (${totalModels})` },
            { key: "active", label: `使用中 (${activeModels})` },
            { key: "error", label: `异常 (${errorModels})` },
            { key: "stopped", label: `停用 (${stoppedModels})` },
          ]}
          style={{ marginBottom: 0 }}
        />
        <SearchAndFilterContainer>
          <Select<SortType>
            placeholder="选择排序方式"
            options={sortOptions}
            value={sortBy}
            onChange={(value) => setSortBy(value)}
            style={{ width: 180, borderRadius: "8px" }}
          />
          <StyledSearch
            placeholder="搜索模型关键词"
            prefix={<SearchOutlined style={{ color: DEFAULT_PRIMARY_COLOR }} />}
            value={searchKeyword}
            onChange={(e) => setSearchKeyword(e.target.value)}
            allowClear
          />
        </SearchAndFilterContainer>
      </TabsAndSearchContainer>

      {/* 标签筛选区域 */}
      {allTags.length > 0 && (
        <TagFilterContainer>
          <span style={{ color: "#666", fontSize: 14 }}>标签筛选：</span>
          {allTags.map((tag) => (
            <TagFilterButton
              key={tag}
              $active={selectedTags.includes(tag)}
              onClick={() => {
                setSelectedTags((prev) =>
                  prev.includes(tag)
                    ? prev.filter((t) => t !== tag)
                    : [...prev, tag],
                );
              }}
            >
              {tag}
            </TagFilterButton>
          ))}
          {selectedTags.length > 0 && (
            <ClearTagButton onClick={() => setSelectedTags([])}>
              清除
            </ClearTagButton>
          )}
        </TagFilterContainer>
      )}

      {/* 模型卡片展示 */}
      {isLoading ? (
        <CardGrid gutter={[24, 24]}>
          {Array.from({ length: 8 }).map((_, idx) => (
            <CardCol key={idx}>
              <Card style={{ height: 240, borderRadius: 12 }}>
                <div style={{ display: "flex", gap: 12 }}>
                  <Skeleton.Avatar active size={48} shape="square" />
                  <div style={{ flex: 1 }}>
                    <Skeleton title={false} paragraph={{ rows: 2, width: ["60%", "80%"]}} active />
                  </div>
                </div>
                <div style={{ marginTop: 16 }}>
                  <Skeleton paragraph={{ rows: 2, width: ["40%", "60%"]}} title={false} active />
                </div>
              </Card>
            </CardCol>
          ))}
        </CardGrid>
      ) : filteredModels.length === 0 ? (
        <EmptyText>暂无模型数据</EmptyText>
      ) : (
        <CardGrid gutter={[24, 24]}>
          {filteredModels.map((model) => (
            <CardCol key={model.id}>
              <StyledCard
                bordered={false}
                onClick={() => router.push(`/manage/admin/modelManagement/config?id=${model.id}`)}
              >
                <CardContentWrapper>
                  <TopSection>
                    <div style={{ display: "flex", alignItems: "center", gap: 8, flex: 1, minWidth: 0 }}>
                      <ModelCardIcon $hasIcon={!!model.coverImage}>
                        {model.coverImage && (
                          <img
                            src={model.coverImage}
                            alt={model.name}
                            style={{ width: "100%", height: "100%", objectFit: "cover", borderRadius: 8 }}
                          />
                        )}
                      </ModelCardIcon>
                      {/* ✅ 用 EllipsisText 替换，length 控制超出字数 */}
                      <ModelName>
                        <EllipsisText text={model.name} length={12} />
                      </ModelName>
                    </div>
                    <StatusTag $color={getStatusColor(model.status)}>
                      {model.status}
                    </StatusTag>
                  </TopSection>

                  {/* ✅ 用 EllipsisText 替换描述的 Tooltip */}
                  <ModelDescription>
                    <EllipsisText text={model.desc || "暂无描述"} length={24} />
                  </ModelDescription>

                  {/* 标签显示 */}
                  <TagsRow>
                    {model.tags && model.tags.length > 0 ? (
                      model.tags.map((tag) => (
                        <ModelTagChip key={tag.id}>
                          {/* ✅ 标签也用 EllipsisText */}
                          <EllipsisText text={tag.tagName} length={6} />
                        </ModelTagChip>
                      ))
                    ) : (
                      <NoTagChip>暂无标签</NoTagChip>
                    )}
                  </TagsRow>

                  <BottomSection>
                    <InfoColumn>
                      {/* ✅ 供应商名称也用 EllipsisText */}
                      <EllipsisText text={`供应商: ${model.modelSupply.name}`} length={10} />
                      <span>创建时间: {formatDate(model.createTime)}</span>
                    </InfoColumn>
                    <InfoColumn>
                      <span>已使用tokens: {(model.tokenUsage / 10000).toFixed(1)}万</span>
                      <span>已用时间: {calculateUsedTime(model.createTime)}</span>
                    </InfoColumn>
                  </BottomSection>
                </CardContentWrapper>
              </StyledCard>
            </CardCol>
          ))}
        </CardGrid>
      )}
    </PageWrapper>
  );
};

export default ModelManagement;

// ========== Styled Components ==========

const StatsCard = styled(Card)`
  border-radius: 12px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.06);
  border: 1px solid #f0f0f0;

  .ant-statistic-title {
    color: #666;
    font-size: 14px;
    margin-bottom: 8px;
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

const TagFilterContainer = styled.div`
  display: flex;
  align-items: center;
  gap: 12px;
  flex-wrap: wrap;
  margin-bottom: 24px;
`;

const TagFilterButton = styled.button<{ $active: boolean }>`
  padding: 4px 12px;
  border: 1px solid ${(props) => props.$active ? DEFAULT_PRIMARY_COLOR : "#d9d9d9"};
  border-radius: 16px;
  background: ${(props) => props.$active ? DEFAULT_PRIMARY_COLOR : "#fff"};
  color: ${(props) => props.$active ? "#fff" : "#666"};
  font-size: 12px;
  cursor: pointer;
  transition: all 0.2s;

  &:hover {
    border-color: ${DEFAULT_PRIMARY_COLOR};
    color: ${(props) => props.$active ? "#fff" : DEFAULT_PRIMARY_COLOR};
  }
`;

const ClearTagButton = styled.button`
  padding: 4px 12px;
  border: 1px solid #d9d9d9;
  border-radius: 16px;
  background: #fff;
  color: #999;
  font-size: 12px;
  cursor: pointer;
  margin-left: 8px;

  &:hover {
    border-color: ${DEFAULT_PRIMARY_COLOR};
    color: ${DEFAULT_PRIMARY_COLOR};
  }
`;

const CardGrid = styled(Row)`
  margin: 0 -12px;
`;

const CardCol = styled(Col)`
  padding: 12px;
  @media (min-width: 1400px) {
    flex: 0 0 33.3333%;
    max-width: 33.3333%;
  }
  @media (max-width: 1399px) and (min-width: 1100px) {
    flex: 0 0 50%;
    max-width: 50%;
  }
  @media (max-width: 1099px) {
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
  height: 240px;
  cursor: pointer;
  box-shadow: 0px 4px 4px 0px rgba(74, 130, 234, 0.2) !important;

  &:hover {
    transform: translateY(-2px);
    box-shadow: 0 12px 24px rgba(0, 0, 0, 0.2) !important;
  }

  .ant-card-body {
    height: 100%;
    padding: 0;
    box-sizing: border-box;
  }
`;

const CardContentWrapper = styled.div`
  display: flex;
  flex-direction: column;
  height: 100%;
`;

const TopSection = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  margin-bottom: 8px;
  min-width: 0;
`;

const ModelCardIcon = styled.div<{ $hasIcon?: boolean }>`
  width: 48px;
  height: 48px;
  border-radius: 8px;
  background: ${({ $hasIcon }) => $hasIcon ? "transparent" : "#e6f4ff"};
  flex-shrink: 0;
  overflow: hidden;
`;

const ModelName = styled.div`
  font-size: 16px;
  font-weight: 500;
  color: #1f1f1f;
  flex: 1;
  min-width: 0;
  overflow: hidden;
`;

const StatusTag = styled.span<{ $color: string }>`
  display: inline-block;
  padding: 4px 12px;
  border-radius: 12px;
  font-size: 12px;
  font-weight: 500;
  background: ${(props) => props.$color}20;
  color: ${(props) => props.$color};
  border: 1px solid ${(props) => props.$color}40;
  flex-shrink: 0;
  margin-left: 8px;
`;

const ModelDescription = styled.div`
  font-size: 14px;
  color: #595959;
  line-height: 1.5;
  margin-bottom: 8px;
  overflow: hidden;
`;

const TagsRow = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-bottom: 12px;
  max-height: 48px;
  overflow: hidden;
`;

const ModelTagChip = styled.span`
  padding: 2px 8px;
  background: #f0f8ff;
  border: 1px solid #1890ff;
  border-radius: 12px;
  font-size: 11px;
  color: #1890ff;
  max-width: 100px;
  overflow: hidden;
`;

const NoTagChip = styled.span`
  padding: 2px 8px;
  background: #f5f5f5;
  border: 1px solid #d9d9d9;
  border-radius: 12px;
  font-size: 11px;
  color: #999;
`;

const BottomSection = styled.div`
  display: flex;
  gap: 12px;
  margin-top: auto;
`;

const InfoColumn = styled.div`
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 4px;
  font-size: 12px;
  color: #808080;
  min-width: 0;

  span {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
`;

const EmptyText = styled.div`
  color: #bbb;
  text-align: center;
  width: 100%;
  padding: 60px 0;
  font-size: 14px;
`;
