// src/app/(auth)/(manage)/knowledge/Components/KnowledgeBaseAudit/index.tsx
"use client";

import { Empty, Skeleton, Tabs } from "antd";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { trpc } from "src/server/trpc/api";

import { AuditCounts, AuditRecord, AuditStatus } from "../../types";
import AuditCard from "./AuditCard";
import { AuditSubTabs } from "./styles";

interface KnowledgeBaseAuditProps {
  auditCounts?: AuditCounts;
  onAuditComplete?: () => void;
}

function KnowledgeBaseAudit({ auditCounts }: KnowledgeBaseAuditProps) {
  const router = useRouter();
  // 三个 tab：待处理（pending）/ 已驳回（rejected）/ 已生效记录（approved + admin_edit）
  const [auditStatus, setAuditStatus] = useState<string>("pending");

  const queryStatus = auditStatus === "effective" ? "approved" : auditStatus;
  const { data: auditData, isLoading: auditLoading } = trpc.audit.getAuditList.useQuery(
    { status: queryStatus },
  );

  const handleViewDetail = (record: AuditRecord) => {
    router.push(`/knowledge/audit/${record.id}`);
  };

  const tabItems = [
    {
      key: "pending",
      label: `待处理 (${auditCounts?.pending ?? 0})`,
    },
    {
      key: "rejected",
      label: `已驳回 (${auditCounts?.rejected ?? 0})`,
    },
    {
      key: "effective",
      label: `已生效记录 (${auditCounts?.approved ?? 0})`,
    },
  ];

  const auditList = (auditData?.data ?? []) as AuditRecord[];

  const renderBody = () => {
    if (auditLoading) {
      return (
        <div>
          {Array.from({ length: 3 }).map((_, idx) => (
            <div key={idx} style={{ marginBottom: 12 }}>
              <Skeleton active paragraph={{ rows: 1 }} />
            </div>
          ))}
        </div>
      );
    }

    if (auditList.length === 0) {
      const emptyText = auditStatus === "pending"
        ? "暂无待处理审核"
        : auditStatus === "rejected"
          ? "暂无已驳回审核"
          : "暂无已生效记录";
      return <Empty description={emptyText} />;
    }

    return (
      <div>
        {auditList
          // effective tab 仅展示 approved（包含 admin_edit）记录
          .filter((r) => auditStatus !== "effective" || r.status === AuditStatus.APPROVED)
          .map((record) => (
            <AuditCard
              key={record.id}
              record={record}
              onViewDetail={handleViewDetail}
            />
          ))}
      </div>
    );
  };

  return (
    <>
      <AuditSubTabs>
        <Tabs
          activeKey={auditStatus}
          onChange={setAuditStatus}
          items={tabItems}
        />
      </AuditSubTabs>

      {renderBody()}
    </>
  );
}

export default KnowledgeBaseAudit;
