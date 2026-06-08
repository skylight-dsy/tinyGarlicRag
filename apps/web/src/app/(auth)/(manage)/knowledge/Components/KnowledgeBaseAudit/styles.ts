// Components/KnowledgeBaseAudit/styles.ts
import { Button, Card } from "antd";
import styled from "styled-components";

export const AuditSubTabs = styled.div`
  margin-bottom: 16px;
`;

export const AuditCard = styled(Card)`
  border-radius: 12px;
  overflow: hidden;
  transition: transform 0.2s, box-shadow 0.3s;
  border: 1px solid #e8e8e8;
  height: 100%;
  min-height: 300px;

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

export const AuditCardHeader = styled.div`
  display: flex;
  gap: 12px;
  margin-bottom: 12px;
`;

export const AuditImageWrapper = styled.div`
  width: 64px;
  height: 64px;
  border-radius: 8px;
  overflow: hidden;
  flex-shrink: 0;
`;

export const AuditHeaderContent = styled.div`
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 8px;
  min-width: 0;
`;

export const AuditTitleRow = styled.div`
  display: flex;
  align-items: center;
  gap: 8px;
`;

export const AuditTitle = styled.h3`
  font-size: 16px;
  font-weight: 500;
  margin: 0;
  color: #1f1f1f;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
`;

export const AuditDescription = styled.p`
  font-size: 13px;
  color: #595959;
  margin: 0 0 12px 0;
  line-height: 1.5;
  flex: 1;
`;

export const AuditInfoSection = styled.div`
  display: flex;
  flex-direction: column;
  gap: 6px;
  margin-bottom: 16px;
`;

export const AuditInfoItem = styled.div`
  display: flex;
  align-items: center;
  font-size: 13px;
`;

export const AuditInfoLabel = styled.span`
  color: #8c8c8c;
  flex-shrink: 0;
`;

export const AuditInfoValue = styled.span`
  color: #262626;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
`;

export const AuditActionButtons = styled.div`
  display: flex;
  gap: 8px;
  margin-top: auto;
`;

export const ViewDetailButton = styled(Button)`
  flex: 1;
  border-radius: 6px;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 4px;
`;

export const ApproveButton = styled(Button)`
  flex: 1;
  border-radius: 6px;
  background-color: #52c41a;
  border-color: #52c41a;
  color: white;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 4px;

  &:hover {
    background-color: #73d13d !important;
    border-color: #73d13d !important;
    color: white !important;
  }
`;

export const RejectButton = styled(Button)`
  flex: 1;
  border-radius: 6px;
  background-color: #ff4d4f;
  border-color: #ff4d4f;
  color: white;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 4px;

  &:hover {
    background-color: #ff7875 !important;
    border-color: #ff7875 !important;
    color: white !important;
  }
`;

export const DetailContent = styled.div`
  display: flex;
  flex-direction: column;
  gap: 16px;
`;

export const DetailRow = styled.div`
  display: flex;
  align-items: flex-start;
`;

export const DetailLabel = styled.span`
  color: #8c8c8c;
  width: 100px;
  flex-shrink: 0;
`;

export const DetailValue = styled.span`
  color: #262626;
  flex: 1;
  word-break: break-word;
`;

// ========== 审核列表新版样式（行式列表，匹配设计稿）==========

export const AuditListRow = styled.div`
  display: flex;
  align-items: center;
  gap: 16px;
  padding: 16px 20px;
  background: #fff;
  border: 1px solid #f0f0f0;
  border-radius: 8px;
  margin-bottom: 12px;
  cursor: pointer;
  transition: box-shadow 0.2s, border-color 0.2s;

  &:hover {
    border-color: #d9d9d9;
    box-shadow: 0 2px 8px rgba(0, 0, 0, 0.06);
  }
`;

export const AuditListIcon = styled.div`
  width: 40px;
  height: 40px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 8px;
  background: #f5f7fb;
  color: #4a78ff;
  font-size: 20px;
  flex-shrink: 0;
`;

export const AuditListTextCol = styled.div`
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 6px;
`;

export const AuditListTitle = styled.div`
  display: flex;
  align-items: center;
  font-size: 15px;
  font-weight: 500;
  color: #1f1f1f;
  line-height: 1.4;

  & > span:first-child {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    max-width: 360px;
  }
`;

export const AuditListTriggerSuffix = styled.span`
  margin-left: 8px;
  color: #8c8c8c;
  font-weight: 400;
  font-size: 13px;
`;

export const AuditListMeta = styled.div`
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 13px;
  color: #8c8c8c;

  span {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
`;

export const AuditListStatus = styled.span<{ color: string }>`
  flex-shrink: 0;
  font-size: 14px;
  font-weight: 500;
  color: ${(props) => props.color};
  padding: 4px 12px;
  border-radius: 4px;
  background: ${(props) => props.color}14;
`;
