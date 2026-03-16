// Components/KnowledgeBaseAudit/AuditCard.tsx
"use client";

import { CheckOutlined, CloseOutlined, EyeOutlined } from "@ant-design/icons";
import { formatDate } from "src/utils/dayjs";
import { default_agent_jpg } from "src/utils/fetchUrls";

import EllipsisText from "../../configureKnowledge/Components/EllipsisText";
import { AuditRecord, AuditStatus,auditStatusConfig } from "../../types";
import { CardImage, StatusTag } from "../common/styles";
import {
  ApproveButton,
  AuditActionButtons,
  AuditCard as StyledAuditCard,
  AuditCardHeader,
  AuditDescription,
  AuditHeaderContent,
  AuditImageWrapper,
  AuditInfoItem,
  AuditInfoLabel,
  AuditInfoSection,
  AuditInfoValue,
  AuditTitle,
  AuditTitleRow,
  RejectButton,
  ViewDetailButton,
} from "./styles";

interface AuditCardProps {
  record: AuditRecord;
  onViewDetail: (record: AuditRecord) => void;
  onApprove: (id: number) => void;
  onReject: (id: number) => void;
}

function AuditCard({ record, onViewDetail, onApprove, onReject }: AuditCardProps) {
  const statusInfo = auditStatusConfig[record.status] || { text: "未知状态", color: "#8c8c8c" };

  return (
    <StyledAuditCard bordered={false}>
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
          <AuditTitleRow>
            <AuditTitle>{record.knowledgeBase?.name || "未知智能体"}</AuditTitle>
          </AuditTitleRow>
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
      </AuditInfoSection>

      <AuditActionButtons>
        <ViewDetailButton onClick={() => onViewDetail(record)}>
          <EyeOutlined /> 查看详情
        </ViewDetailButton>
        {record.status === AuditStatus.PENDING && (
          <>
            <ApproveButton onClick={() => onApprove(record.id)}>
              <CheckOutlined /> 通过
            </ApproveButton>
            <RejectButton onClick={() => onReject(record.id)}>
              <CloseOutlined /> 拒绝
            </RejectButton>
          </>
        )}
      </AuditActionButtons>
    </StyledAuditCard>
  );
}

export default AuditCard;
