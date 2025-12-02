"use client";

import { PlusOutlined } from "@ant-design/icons";
import { Button, Card, Col, Input, Modal,Row, Select, Statistic } from "antd";
import { useRouter } from "next/navigation";
import React, { useState } from "react";
import { trpc } from "src/server/trpc/api";
import styled from "styled-components";

const PRIMARY_COLOR = "#2597fe";

const ModelManagement: React.FC = () => {
  const router = useRouter();
  const [searchKeyword, setSearchKeyword] = useState("");
  const [statusFilter, setStatusFilter] = useState<string | null>(null);
  const [sortBy, setSortBy] = useState<"usage" | "name">("usage");
  const [selectedModel, setSelectedModel] = useState<any>(null);
  const [modalVisible, setModalVisible] = useState(false);

  // 获取模型数据
  const { data: modelsData, isLoading, refetch } = trpc.manage.getModels.useQuery();
  const models = modelsData?.data || [];

  const handleModelClick = (model: any) => {
    setSelectedModel(model);
    setModalVisible(true);
  };

  const handleModalClose = () => {
    setModalVisible(false);
    setSelectedModel(null);
  };

  // 统计数据
  const totalUsage = models.reduce((sum, model) => sum + model.tokenUsage, 0);
  const activeModels = models.filter((model) => model.status === "使用中").length;
  const errorModels = models.filter((model) => model.status === "异常").length;
  const totalModels = models.length;

  // 过滤和排序模型
  const filteredModels = models
    .filter((model) => {
      const matchesSearch = model.modelName.toLowerCase().includes(searchKeyword.toLowerCase()) ||
                           model.modelSupply.name.toLowerCase().includes(searchKeyword.toLowerCase()) ||
                           (model.desc?.toLowerCase().includes(searchKeyword.toLowerCase()));
      const matchesStatus = !statusFilter ||
                           (statusFilter === "全部") ||
                           model.status === statusFilter;
      return matchesSearch && matchesStatus;
    })
    .sort((a, b) => {
      if (sortBy === "usage") {
        return b.tokenUsage - a.tokenUsage;
      } else {
        return a.modelName.localeCompare(b.modelName);
      }
    });

  const getStatusColor = (status: string) => {
    switch (status) {
      case "使用中": return "#52c41a";
      case "异常": return "#ff4d4f";
      case "停用": return "#d9d9d9";
      default: return "#1890ff";
    }
  };

  const formatDate = (date: Date) => {
    return new Date(date).toLocaleDateString("zh-CN");
  };

  const calculateUsedTime = (createTime: Date) => {
    const now = new Date();
    const created = new Date(createTime);
    const diffTime = Math.abs(now.getTime() - created.getTime());
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return `${diffDays}天`;
  };

  return (
    <PageWrapper>
      <HeaderBar>
        <HeaderTitle>大模型列表</HeaderTitle>
        <Button
          type="primary"
          icon={<PlusOutlined />}
          onClick={() => router.push("/manage/admin/modelManagement/create")}
          style={{ borderRadius: 10, height: 40, fontWeight: 400, fontSize: 14 }}
        >
          新增大模型
        </Button>
      </HeaderBar>

      <Content>
        {/* 统计卡片 */}
        <Row gutter={[24, 24]} style={{ marginBottom: 32 }}>
          <Col xs={24} sm={12} md={6}>
            <StatsCard>
              <Statistic
                title="总用量"
                value={Math.round(totalUsage / 10000)}
                suffix="万tokens"
                valueStyle={{ color: PRIMARY_COLOR, fontSize: 24, fontWeight: 400 }}
              />
            </StatsCard>
          </Col>
          <Col xs={24} sm={12} md={6}>
            <StatsCard>
              <Statistic
                title="活跃模型数"
                value={activeModels}
                valueStyle={{ color: PRIMARY_COLOR, fontSize: 24, fontWeight: 400 }}
              />
            </StatsCard>
          </Col>
          <Col xs={24} sm={12} md={6}>
            <StatsCard>
              <Statistic
                title="异常模型数"
                value={errorModels}
                valueStyle={{ color: PRIMARY_COLOR, fontSize: 24, fontWeight: 400 }}
              />
            </StatsCard>
          </Col>
          <Col xs={24} sm={12} md={6}>
            <StatsCard>
              <Statistic
                title="模型总数"
                value={totalModels}
                valueStyle={{ color: PRIMARY_COLOR, fontSize: 24, fontWeight: 400 }}
              />
            </StatsCard>
          </Col>
        </Row>

        {/* 搜索和筛选 */}
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 24 }}>
          <FilterTabs>
            <FilterTab
              $active={statusFilter === null}
              onClick={() => setStatusFilter(null)}
            >
              全部
            </FilterTab>
            <FilterTab
              $active={statusFilter === "使用中"}
              onClick={() => setStatusFilter("使用中")}
            >
              使用中
            </FilterTab>
            <FilterTab
              $active={statusFilter === "异常"}
              onClick={() => setStatusFilter("异常")}
            >
              异常
            </FilterTab>
            <FilterTab
              $active={statusFilter === "停用"}
              onClick={() => setStatusFilter("停用")}
            >
              停用
            </FilterTab>
          </FilterTabs>
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <Select
              value={sortBy}
              onChange={setSortBy}
              style={{ width: 140 }}
              options={[
                { value: "usage", label: "按使用量排序" },
                { value: "name", label: "按名称排序" },
              ]}
            />
            <Input.Search
              placeholder="搜索模型关键词"
              allowClear
              value={searchKeyword}
              onChange={(e) => setSearchKeyword(e.target.value)}
              style={{ width: 300 }}
            />
          </div>
        </div>

        {/* 模型卡片展示 */}
        <ModelGrid>
          {isLoading && <div style={{ color: "#bbb", textAlign: "center", width: "100%" }}>加载中...</div>}
          {!isLoading && filteredModels.length === 0 && (
            <div style={{ color: "#bbb", textAlign: "center", width: "100%" }}>暂无模型数据</div>
          )}
          {filteredModels.map((model) => (
            <ModelCard key={model.id} onClick={() => handleModelClick(model)}>
              <div
                style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 12 }}
              >
                <ModelName>{model.modelName}</ModelName>
                <StatusTag $color={getStatusColor(model.status)}>
                  {model.status}
                </StatusTag>
              </div>
              <ModelDescription>{model.desc || "暂无描述"}</ModelDescription>
              <div style={{ marginTop: 16, fontSize: 12, color: "#999", lineHeight: 1.6 }}>
                <div style={{ display: "flex", justifyContent: "space-between", paddingRight: "20px" }}>
                  <div>
                    <div style={{ marginBottom: 4 }}>供应商: {model.modelSupply.name}</div>
                    <div>创建时间: {formatDate(model.createTime)}</div>
                  </div>
                  <div>
                    <div style={{ marginBottom: 4 }}>已使用tokens: {Math.round(model.tokenUsage / 10000)}万</div>
                    <div>已用时间: {calculateUsedTime(model.createTime)}</div>
                  </div>
                </div>
              </div>
            </ModelCard>
          ))}
        </ModelGrid>

        <Modal
          title="模型详情"
          open={modalVisible}
          onCancel={handleModalClose}
          footer={[
            <Button 
              key="detail" 
              onClick={() => {
                handleModalClose();
                router.push(`/manage/admin/modelManagement/config?id=${selectedModel?.id}`);
              }}
            >
              查看详情
            </Button>,
            <Button key="confirm" type="primary" onClick={handleModalClose}>
              确定
            </Button>,
          ]}
          width={600}
        >
          {selectedModel && (
            <ModelDetailContent>
              <ModelIconSection>
                <ModelIcon $hasImage={!!selectedModel.coverImage}>
                  {selectedModel.coverImage ? (
                    <img src={selectedModel.coverImage} alt="模型图标" />
                  ) : (
                    <div style={{ color: "#fff", fontSize: "24px" }}>
                      {selectedModel.modelName.charAt(0)}
                    </div>
                  )}
                </ModelIcon>
                <ModelInfo>
                  <ModelDetailName>{selectedModel.modelName}</ModelDetailName>
                  <ModelSupplier>供应商：{selectedModel.modelSupply.name}</ModelSupplier>
                </ModelInfo>
              </ModelIconSection>

              <DetailItem>
                <DetailLabel>描述：</DetailLabel>
                <DetailValue>{selectedModel.desc || "暂无描述"}</DetailValue>
              </DetailItem>

              <DetailItem>
                <DetailLabel>能力标签：</DetailLabel>
                <TagsContainer>
                  {selectedModel.tags?.length > 0 ? (
                    selectedModel.tags.map((tag: any) => (
                      <DetailTag key={tag.id}>{tag.tagName}</DetailTag>
                    ))
                  ) : (
                    <span style={{ color: "#999" }}>暂无标签</span>
                  )}
                </TagsContainer>
              </DetailItem>
            </ModelDetailContent>
          )}
        </Modal>
      </Content>
    </PageWrapper>
  );
};

export default ModelManagement;

// 样式组件
const PageWrapper = styled.div`
  height: 100vh;
  background: #fff;
  display: flex;
  flex-direction: column;
`;

const HeaderBar = styled.div`
  height: 64px;
  padding: 0 70px;
  display: flex;
  align-items: center;
  border-bottom: 1px solid #f0f0f0;
  justify-content: space-between;
  background: #fff;
`;

const HeaderTitle = styled.div`
  font-size: 20px;
  font-weight: 700;
  letter-spacing: 1px;
`;

const Content = styled.div`
  flex: 1;
  padding: 32px 70px;
  overflow-y: auto;
`;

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

const FilterTabs = styled.div`
  display: flex;
  align-items: center;
  gap: 32px;
`;

const FilterTab = styled.div<{ $active: boolean }>`
  font-size: 16px;
  font-weight: 500;
  color: ${(props) => props.$active ? PRIMARY_COLOR : "#8c8c8c"};
  cursor: pointer;
  padding-bottom: 8px;
  border-bottom: 2px solid ${(props) => props.$active ? PRIMARY_COLOR : "transparent"};
  transition: all 0.2s;

  &:hover {
    color: ${PRIMARY_COLOR};
  }
`;

const ModelGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(400px, 1fr));
  gap: 20px;
`;

const ModelCard = styled.div`
  border-radius: 12px;
  border: 1px solid #f0f0f0;
  background: #fff;
  padding: 20px;
  transition: all 0.2s;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.04);

  &:hover {
    border-color: ${PRIMARY_COLOR};
    box-shadow: 0 4px 16px rgba(37, 151, 254, 0.1);
  }
`;

const ModelName = styled.div`
  font-size: 18px;
  font-weight: 600;
  color: #262626;
  margin-bottom: 4px;
`;

const ModelDescription = styled.div`
  font-size: 14px;
  color: #595959;
  line-height: 1.5;
  margin: 12px 0;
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
`;

const ModelDetailContent = styled.div`
  padding: 16px 0;
`;

const ModelIconSection = styled.div`
  display: flex;
  align-items: center;
  margin-bottom: 24px;
`;

const ModelIcon = styled.div<{ $hasImage: boolean }>`
  width: 80px;
  height: 80px;
  border-radius: 12px;
  background: ${({ $hasImage }) => $hasImage ? "transparent" : PRIMARY_COLOR};
  display: flex;
  align-items: center;
  justify-content: center;
  margin-right: 16px;
  overflow: hidden;

  img {
    width: 100%;
    height: 100%;
    object-fit: cover;
  }
`;

const ModelInfo = styled.div`
  flex: 1;
`;

const ModelDetailName = styled.div`
  font-size: 20px;
  font-weight: 600;
  color: #262626;
  margin-bottom: 8px;
`;

const ModelSupplier = styled.div`
  font-size: 14px;
  color: #595959;
`;

const DetailItem = styled.div`
  margin-bottom: 16px;
`;

const DetailLabel = styled.span`
  font-size: 14px;
  font-weight: 500;
  color: #262626;
  margin-right: 8px;
`;

const DetailValue = styled.span`
  font-size: 14px;
  color: #595959;
`;

const TagsContainer = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 4px;
`;

const DetailTag = styled.span`
  padding: 4px 12px;
  background: #f5f5f5;
  border: 1px solid #e8e8e8;
  border-radius: 16px;
  font-size: 12px;
  color: #595959;
`;
