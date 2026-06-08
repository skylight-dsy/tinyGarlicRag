"use client";

import { FileTextOutlined, RedoOutlined, StopOutlined } from "@ant-design/icons";
import { Badge, Button, Empty, message, Modal, Skeleton, Tabs, Tag } from "antd";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { trpc } from "src/server/trpc/api";
import { formatDate } from "src/utils/dayjs";
import styled from "styled-components";

import {
  AuditRecord,
  AuditStatus,
  auditStatusConfig,
  AuditTriggerReason,
  auditTriggerReasonConfig,
} from "../../types";
import {
  AuditListIcon,
  AuditListMeta,
  AuditListRow,
  AuditListStatus,
  AuditListTextCol,
  AuditListTitle,
  AuditListTriggerSuffix,
  AuditSubTabs,
} from "../KnowledgeBaseAudit/styles";

interface MyPendingAuditProps {
  onAuditComplete?: () => void; // 新增：审核操作完成回调
}

function MyPendingAudit({ onAuditComplete }: MyPendingAuditProps) {
  const router = useRouter();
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
    router.push(`/knowledge/audit/${record.id}?from=myPending`);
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
      <div>
        <AuditSubTabs>
          <Tabs
            activeKey={auditStatus}
            onChange={setAuditStatus}
            items={auditTabItems}
            size="small"
          />
        </AuditSubTabs>
        <div>
          {Array.from({ length: 3 }).map((_, idx) => (
            <div key={idx} style={{ marginBottom: 12 }}>
              <Skeleton active paragraph={{ rows: 1 }} />
            </div>
          ))}
        </div>
      </div>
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
        <div>
          {auditList.map((record) => {
            const statusInfo = auditStatusConfig[record.status] || { text: "未知状态", color: "#8c8c8c" };
            const triggerInfo = record.triggerReason
              ? auditTriggerReasonConfig[record.triggerReason]
              : null;

            const triggerSuffix = (() => {
              switch (record.triggerReason) {
                case AuditTriggerReason.CREATE: return "新建";
                case AuditTriggerReason.UPDATE: return "修改";
                case AuditTriggerReason.ADMIN_EDIT: return "代提";
                default: return null;
              }
            })();

            const statusColorOverride = (() => {
              if (record.status === AuditStatus.REJECTED) return "#ff4d4f";
              if (record.status === AuditStatus.APPROVED) return "#52c41a";
              if (record.status === AuditStatus.PENDING) return "#faad14";
              return "#8c8c8c";
            })();

            return (
              <AuditListRow key={record.id} onClick={() => handleViewDetail(record)}>
                <AuditListIcon>
                  <FileTextOutlined />
                </AuditListIcon>
                <AuditListTextCol>
                  <AuditListTitle>
                    <span>{record.knowledgeBase?.name || "未知智能体"}</span>
                    {triggerSuffix && (
                      <AuditListTriggerSuffix>
                        · {triggerSuffix}
                      </AuditListTriggerSuffix>
                    )}
                    {triggerInfo && (
                      <Tag color={triggerInfo.color} style={{ marginLeft: 8 }}>
                        {triggerInfo.text}
                      </Tag>
                    )}
                  </AuditListTitle>
                  <AuditListMeta>
                    <span>提交人：{record.applicant?.name || "未知"}</span>
                    <span>·</span>
                    <span>{record.applicant?.department?.name || "未知部门"}</span>
                    <span>·</span>
                    <span>{formatDate(record.createTime)}</span>
                    {record.rejectReason && (
                      <>
                        <span>·</span>
                        <RejectReason>拒绝原因：{record.rejectReason}</RejectReason>
                      </>
                    )}
                  </AuditListMeta>
                </AuditListTextCol>
                <MyPendingRightArea>
                  <AuditListStatus color={statusColorOverride}>
                    {statusInfo.text}
                  </AuditListStatus>
                  {record.status === AuditStatus.PENDING && (
                    <Button
                      size="small"
                      icon={<StopOutlined />}
                      onClick={(event) => {
                        event.stopPropagation();
                        handleCancel(record.id);
                      }}
                    >
                      取消审核
                    </Button>
                  )}
                  {(record.status === AuditStatus.REJECTED || record.status === AuditStatus.CANCELLED) && (
                    <Button
                      size="small"
                      type="primary"
                      icon={<RedoOutlined />}
                      onClick={(event) => {
                        event.stopPropagation();
                        handleResubmit(record.knowledgeBaseId);
                      }}
                    >
                      重新提交
                    </Button>
                  )}
                </MyPendingRightArea>
              </AuditListRow>
            );
          })}
        </div>
      )}
    </>
  );
}

export default MyPendingAudit;

const MyPendingRightArea = styled.div`
  display: flex;
  align-items: center;
  gap: 8px;
  flex-shrink: 0;
`;

const RejectReason = styled.span`
  color: #ff4d4f;
`;
