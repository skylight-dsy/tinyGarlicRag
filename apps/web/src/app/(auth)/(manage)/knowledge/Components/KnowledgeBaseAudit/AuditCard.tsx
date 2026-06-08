// Components/KnowledgeBaseAudit/AuditCard.tsx
"use client";

import { FileTextOutlined } from "@ant-design/icons";
import { Tag } from "antd";
import { formatDate } from "src/utils/dayjs";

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
} from "./styles";

interface AuditCardProps {
  record: AuditRecord;
  onViewDetail: (record: AuditRecord) => void;
}

function AuditCard({ record, onViewDetail }: AuditCardProps) {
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

  // 已驳回行使用红色状态文字、已通过行使用绿色，与设计稿一致
  const statusColorOverride = (() => {
    if (record.status === AuditStatus.REJECTED) return "#ff4d4f";
    if (record.status === AuditStatus.APPROVED) return "#52c41a";
    if (record.status === AuditStatus.PENDING) return "#faad14";
    return "#8c8c8c";
  })();

  return (
    <AuditListRow onClick={() => onViewDetail(record)}>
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
        </AuditListMeta>
      </AuditListTextCol>
      <AuditListStatus color={statusColorOverride}>
        {statusInfo.text}
      </AuditListStatus>
    </AuditListRow>
  );
}

export default AuditCard;
