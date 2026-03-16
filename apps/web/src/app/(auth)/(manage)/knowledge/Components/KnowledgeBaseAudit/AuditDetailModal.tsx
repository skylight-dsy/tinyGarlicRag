// Components/KnowledgeBaseAudit/AuditDetailModal.tsx
"use client";

import { Modal } from "antd";
import { formatDate } from "src/utils/dayjs";

import { AuditRecord, auditStatusConfig } from "../../types";
import { StatusTag } from "../common/styles";
import { DetailContent, DetailLabel, DetailRow, DetailValue } from "./styles";

interface AuditDetailModalProps {
  visible: boolean;
  record: AuditRecord | null;
  onClose: () => void;
}

function AuditDetailModal({ visible, record, onClose }: AuditDetailModalProps) {
  if (!record) return null;

  const statusInfo = auditStatusConfig[record.status] || { text: "未知状态", color: "#8c8c8c" };

  return (
    <Modal
      title="审核详情"
      open={visible}
      onCancel={onClose}
      footer={null}
      width={600}
    >
      <DetailContent>
        <DetailRow>
          <DetailLabel>智能体名称：</DetailLabel>
          <DetailValue>{record.knowledgeBase?.name}</DetailValue>
        </DetailRow>
        <DetailRow>
          <DetailLabel>描述：</DetailLabel>
          <DetailValue>
            {record.knowledgeBase?.description || "暂无描述"}
          </DetailValue>
        </DetailRow>
        <DetailRow>
          <DetailLabel>申请人：</DetailLabel>
          <DetailValue>{record.applicant?.name}</DetailValue>
        </DetailRow>
        <DetailRow>
          <DetailLabel>部门：</DetailLabel>
          <DetailValue>
            {record.applicant?.department?.name || "未知"}
          </DetailValue>
        </DetailRow>
        <DetailRow>
          <DetailLabel>申请时间：</DetailLabel>
          <DetailValue>{formatDate(record.createTime)}</DetailValue>
        </DetailRow>
        <DetailRow>
          <DetailLabel>审核状态：</DetailLabel>
          <StatusTag color={statusInfo.color}>{statusInfo.text}</StatusTag>
        </DetailRow>
        {record.auditTime && (
          <DetailRow>
            <DetailLabel>审核时间：</DetailLabel>
            <DetailValue>{formatDate(record.auditTime)}</DetailValue>
          </DetailRow>
        )}
        {record.rejectReason && (
          <DetailRow>
            <DetailLabel>拒绝原因：</DetailLabel>
            <DetailValue style={{ color: "#ff4d4f" }}>
              {record.rejectReason}
            </DetailValue>
          </DetailRow>
        )}
      </DetailContent>
    </Modal>
  );
}

export default AuditDetailModal;
