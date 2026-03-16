"use client";

import { EyeOutlined, RedoOutlined, StopOutlined } from "@ant-design/icons";
import { Badge, Button, Card, Col, Empty, message, Modal, Row, Skeleton, Tabs } from "antd";
import { useState } from "react";
import { trpc } from "src/server/trpc/api";
import { formatDate } from "src/utils/dayjs";
import { default_agent_jpg } from "src/utils/fetchUrls";
import styled from "styled-components";

import EllipsisText from "../../configureKnowledge/Components/EllipsisText";
import { AuditRecord, AuditStatus, auditStatusConfig } from "../../types";
import { CardCol, CardGrid, CardImage, StatusTag } from "../common/styles";

interface MyPendingAuditProps {
  onViewDetail: (id: number, name: string, knowledgeBaseId: string) => void;
  onAuditComplete?: () => void; // 新增：审核操作完成回调
}

function MyPendingAudit({ onViewDetail, onAuditComplete }: MyPendingAuditProps) {
  const [auditStatus, setAuditStatus] = useState<string>("pending");

  // 获取自己的审核列表
  const { data: auditData, isLoading, refetch } = trpc.audit.getMyAuditList.useQuery(
    { status: auditStatus === "all" ? undefined : auditStatus },
  );

  // 获取自己的审核数量
  const { data: auditCounts, refetch: refetchCounts } = trpc.audit.getMyPendingAuditCounts.useQuery();

  // 取消审核
  const cancelMutation = trpc.audit.cancelAudit.useMutation({
    onSuccess: () => {
      message.success("已取消审核");
      refetch();
      refetchCounts();
      onAuditComplete?.(); // 通知父组件刷新数据
    },
    onError: (error) => {
      message.error(error.message || "操作失败");
    },
  });

  // 重新提交审核
  const resubmitMutation = trpc.audit.resubmitAudit.useMutation({
    onSuccess: () => {
      message.success("已重新提交审核");
      refetch();
      refetchCounts();
      onAuditComplete?.(); // 通知父组件刷新数据
    },
    onError: (error) => {
      message.error(error.message || "操作失败");
    },
  });

  const handleCancel = (id: number) => {
    Modal.confirm({
      title: "确认取消",
      content: "确定要取消该智能体的审核申请吗？",
      okText: "确认",
      cancelText: "取消",
      onOk: () => {
        cancelMutation.mutate({ id });
      },
    });
  };

  const handleResubmit = (knowledgeBaseId: number) => {
    Modal.confirm({
      title: "确认重新提交",
      content: "确定要重新提交该智能体的审核申请吗？",
      okText: "确认",
      cancelText: "取消",
      onOk: () => {
        resubmitMutation.mutate({ knowledgeBaseId });
      },
    });
  };

  const handleViewDetail = (record: AuditRecord) => {
    if (record.knowledgeBase) {
      onViewDetail(
        record.knowledgeBase.id,
        record.knowledgeBase.name,
        record.knowledgeBase.knowledgeBaseId || "",
      );
    }
  };

  const auditTabItems = [
    {
      key: "pending",
      label: (
        <span>
          待审核
          {(auditCounts?.pending ?? 0) > 0 && (
            <Badge count={auditCounts?.pending} offset={[8, -2]} />
          )}
        </span>
      ),
    },
    { key: "approved", label: `已通过 (${auditCounts?.approved || 0})` },
    { key: "rejected", label: `未通过 (${auditCounts?.rejected || 0})` },
    { key: "cancelled", label: `已取消 (${auditCounts?.cancelled || 0})` },
    { key: "all", label: `全部 (${auditCounts?.total || 0})` },
  ];

  const auditList = (auditData?.data || []) as AuditRecord[];

  if (isLoading) {
    return (
      <>
        <AuditSubTabs>
          <Tabs
            activeKey={auditStatus}
            onChange={setAuditStatus}
            items={auditTabItems}
            size="small"
          />
        </AuditSubTabs>
        <Row gutter={[24, 24]}>
          {Array.from({ length: 4 }).map((_, idx) => (
            <Col key={idx} xs={24} sm={12} md={8} lg={6}>
              <Card style={{ height: 280 }}>
                <Skeleton active avatar paragraph={{ rows: 4 }} />
              </Card>
            </Col>
          ))}
        </Row>
      </>
    );
  }

  return (
    <>
      <AuditSubTabs>
        <Tabs
          activeKey={auditStatus}
          onChange={setAuditStatus}
          items={auditTabItems}
          size="small"
        />
      </AuditSubTabs>

      {auditList.length === 0 ? (
        <Empty description="暂无审核记录" />
      ) : (
        <CardGrid gutter={[24, 24]}>
          {auditList.map((record) => {
            const statusInfo = auditStatusConfig[record.status] || { text: "未知状态", color: "#8c8c8c" };

            return (
              <CardCol key={record.id}>
                <AuditCard bordered={false}>
                  <AuditCardHeader>
                    <AuditImageWrapper>
                      <CardImage
                        src={record.knowledgeBase?.coverImage || default_agent_jpg}
                        alt={record.knowledgeBase?.name}
                        onError={(e) => {
                          const img = e.target as HTMLImageElement;
                          img.src = default_agent_jpg;
                        }}
                      />
                    </AuditImageWrapper>
                    <AuditHeaderContent>
                      <AuditTitle>{record.knowledgeBase?.name || "未知智能体"}</AuditTitle>
                      <StatusTag color={statusInfo.color}>{statusInfo.text}</StatusTag>
                    </AuditHeaderContent>
                  </AuditCardHeader>

                  <AuditDescription>
                    <EllipsisText
                      text={record.knowledgeBase?.description || "暂无描述"}
                      length={50}
                    />
                  </AuditDescription>

                  <AuditInfoSection>
                    <AuditInfoItem>
                      <AuditInfoLabel>申请人：</AuditInfoLabel>
                      <AuditInfoValue>{record.applicant?.name || "未知"}</AuditInfoValue>
                    </AuditInfoItem>
                    <AuditInfoItem>
                      <AuditInfoLabel>部门：</AuditInfoLabel>
                      <AuditInfoValue>
                        {record.applicant?.department?.name || "未知"}
                      </AuditInfoValue>
                    </AuditInfoItem>
                    <AuditInfoItem>
                      <AuditInfoLabel>申请时间：</AuditInfoLabel>
                      <AuditInfoValue>{formatDate(record.createTime)}</AuditInfoValue>
                    </AuditInfoItem>
                    {record.rejectReason && (
                      <AuditInfoItem>
                        <AuditInfoLabel>拒绝原因：</AuditInfoLabel>
                        <AuditInfoValue style={{ color: "#ff4d4f" }}>
                          {record.rejectReason}
                        </AuditInfoValue>
                      </AuditInfoItem>
                    )}
                  </AuditInfoSection>

                  <AuditActionButtons>
                    <ViewDetailButton onClick={() => handleViewDetail(record)}>
                      <EyeOutlined /> 查看详情
                    </ViewDetailButton>
                    {/* 待审核状态显示取消按钮 */}
                    {record.status === AuditStatus.PENDING && (
                      <CancelButton onClick={() => handleCancel(record.id)}>
                        <StopOutlined /> 取消审核
                      </CancelButton>
                    )}
                    {/* 被拒绝或已取消状态显示重新提交按钮 */}
                    {(record.status === AuditStatus.REJECTED || record.status === AuditStatus.CANCELLED) && (
                      <ResubmitButton onClick={() => handleResubmit(record.knowledgeBaseId)}>
                        <RedoOutlined /> 重新提交
                      </ResubmitButton>
                    )}
                  </AuditActionButtons>
                </AuditCard>
              </CardCol>
            );
          })}
        </CardGrid>
      )}
    </>
  );
}

export default MyPendingAudit;

// Styled Components
const AuditSubTabs = styled.div`
  margin-bottom: 16px;
`;

const AuditCard = styled(Card)`
  border-radius: 12px;
  overflow: hidden;
  transition: transform 0.2s, box-shadow 0.3s;
  border: 1px solid #e8e8e8;
  height: 100%;
  min-height: 280px;

  &:hover {
    transform: translateY(-2px);
    box-shadow: 0 12px 24px rgba(0, 0, 0, 0.1);
  }

  .ant-card-body {
    padding: 16px;
    display: flex;
    flex-direction: column;
    height: 100%;
  }
`;

const AuditCardHeader = styled.div`
  display: flex;
  gap: 12px;
  margin-bottom: 12px;
`;

const AuditImageWrapper = styled.div`
  width: 64px;
  height: 64px;
  border-radius: 8px;
  overflow: hidden;
  flex-shrink: 0;
`;

const AuditHeaderContent = styled.div`
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 8px;
  min-width: 0;
`;

const AuditTitle = styled.h3`
  font-size: 16px;
  font-weight: 500;
  margin: 0;
  color: #1f1f1f;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
`;

const AuditDescription = styled.p`
  font-size: 13px;
  color: #595959;
  margin: 0 0 12px 0;
  line-height: 1.5;
  flex: 1;
`;

const AuditInfoSection = styled.div`
  display: flex;
  flex-direction: column;
  gap: 6px;
  margin-bottom: 16px;
`;

const AuditInfoItem = styled.div`
  display: flex;
  align-items: center;
  font-size: 13px;
`;

const AuditInfoLabel = styled.span`
  color: #8c8c8c;
  flex-shrink: 0;
`;

const AuditInfoValue = styled.span`
  color: #262626;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
`;

const AuditActionButtons = styled.div`
  display: flex;
  gap: 8px;
  margin-top: auto;
`;

const ViewDetailButton = styled(Button)`
  flex: 1;
  border-radius: 6px;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 4px;
`;

const CancelButton = styled(Button)`
  flex: 1;
  border-radius: 6px;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 4px;
`;

const ResubmitButton = styled(Button)`
  flex: 1;
  border-radius: 6px;
  background-color: #1890ff;
  border-color: #1890ff;
  color: white;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 4px;

  &:hover {
    background-color: #40a9ff !important;
    border-color: #40a9ff !important;
    color: white !important;
  }
`;
