// src/app/(auth)/(manage)/knowledge/Components/KnowledgeBaseAudit/index.tsx
"use client";

import { Badge, Card, Col, Empty, message, Modal, Row, Skeleton, Tabs } from "antd";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { trpc } from "src/server/trpc/api";

import { AuditCounts, AuditRecord } from "../../types";
import { CardCol, CardGrid } from "../common/styles";
import AuditCard from "./AuditCard";
import RejectModal from "./RejectModal";
import { AuditSubTabs } from "./styles";

interface KnowledgeBaseAuditProps {
  auditCounts?: AuditCounts;
  onAuditComplete?: () => void; // 新增：审核完成回调
}

function KnowledgeBaseAudit({ auditCounts, onAuditComplete }: KnowledgeBaseAuditProps) {
  const router = useRouter();
  const [auditStatus, setAuditStatus] = useState<string>("pending");
  const [rejectModalVisible, setRejectModalVisible] = useState(false);
  const [rejectReason, setRejectReason] = useState("");
  const [currentAuditId, setCurrentAuditId] = useState<number | null>(null);

  // 审核列表查询
  const { data: auditData, isLoading: auditLoading, refetch: refetchAudit } = trpc.audit.getAuditList.useQuery(
    { status: auditStatus === "all" ? undefined : auditStatus },
  );

  // 审核通过
  const approveMutation = trpc.audit.approveAudit.useMutation({
    onSuccess: () => {
      message.success("审核通过");
      refetchAudit();
      onAuditComplete?.(); // 通知父组件刷新数据
    },
    onError: (error) => {
      message.error(error.message || "操作失败");
    },
  });

  // 审核拒绝
  const rejectMutation = trpc.audit.rejectAudit.useMutation({
    onSuccess: () => {
      message.success("已拒绝");
      setRejectModalVisible(false);
      setRejectReason("");
      setCurrentAuditId(null);
      refetchAudit();
      onAuditComplete?.(); // 通知父组件刷新数据
    },
    onError: (error) => {
      message.error(error.message || "操作失败");
    },
  });

  const handleApprove = (id: number) => {
    Modal.confirm({
      title: "确认通过",
      content: "确定要通过该智能体的审核申请吗？",
      okText: "确认",
      cancelText: "取消",
      onOk: () => {
        approveMutation.mutate({ id });
      },
    });
  };

  const handleReject = (id: number) => {
    setCurrentAuditId(id);
    setRejectModalVisible(true);
  };

  const confirmReject = () => {
    if (!currentAuditId) return;
    if (!rejectReason.trim()) {
      message.warning("请输入拒绝原因");
      return;
    }
    rejectMutation.mutate({ id: currentAuditId, rejectReason });
  };

  // 查看详情 - 跳转到智能体配置页面
  const handleViewDetail = (record: AuditRecord) => {
    if (record.knowledgeBase) {
      router.push(
        `/knowledge/configureKnowledge?remoteId=${record.knowledgeBase.knowledgeBaseId
           || ""}&id=${record.knowledgeBase.id}&name=${encodeURIComponent(record.knowledgeBase.name)}`,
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

  if (auditLoading) {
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
              <Card style={{ height: 300 }}>
                <Skeleton active avatar paragraph={{ rows: 5 }} />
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
          {auditList.map((record) => (
            <CardCol key={record.id}>
              <AuditCard
                record={record}
                onViewDetail={handleViewDetail}
                onApprove={handleApprove}
                onReject={handleReject}
              />
            </CardCol>
          ))}
        </CardGrid>
      )}

      <RejectModal
        visible={rejectModalVisible}
        loading={rejectMutation.isLoading}
        rejectReason={rejectReason}
        onReasonChange={setRejectReason}
        onConfirm={confirmReject}
        onCancel={() => {
          setRejectModalVisible(false);
          setRejectReason("");
          setCurrentAuditId(null);
        }}
      />
    </>
  );
}

export default KnowledgeBaseAudit;
