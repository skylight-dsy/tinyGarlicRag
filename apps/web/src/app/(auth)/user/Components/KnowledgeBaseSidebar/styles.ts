import { List } from "antd";
import { ICON_COLOR, ICON_COLOR_HOVER } from "src/app/clientLayout";
import styled from "styled-components";

export const Section = styled.div`
  margin-bottom: 24px;
`;

export const SectionTitle = styled.div`
  color: rgba(20, 20, 20, 1) !important;
  font-size: 14px;
  @media (max-width: 1535px) {
    font-size: 12px;
  }
`;

export const StyledListItem = styled(List.Item)`
  width: 95%;
  height: 32px;
  padding-left: 12px !important;
  border-radius: 8px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  cursor: pointer;
  transition: background-color 0.3s, color 0.3s;
  gap: 10px;
  font-size: 14px !important;
  border-bottom: none !important;
  color: rgba(89, 89, 89, 1) !important;

  &:hover {
    background-color: ${ICON_COLOR_HOVER};
  }

  &.selected {
    background-color: ${ICON_COLOR} !important;
  }

  &.ant-list-item:hover div:nth-child(2) {
    display: flex;
  }
`;

export const MoreLink = styled.a`
  font-size: 14px;
  cursor: pointer;
  display: block;
  margin-top: 8px;
  position: relative;
  left: 48px;
`;

export const DotsButton = styled.div`
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
`;

export const ConversationName = styled.div`
  flex: 1;
  cursor: pointer;
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
`;

export const SpanWithMask = styled.div`
  white-space: nowrap;
  overflow: hidden;
  -webkit-mask-image: linear-gradient(to right, rgba(0, 0, 0, 1) 70%, rgba(0, 0, 0, 0));
  mask-image: linear-gradient(to right, rgba(0, 0, 0, 1) 70%, rgba(0, 0, 0, 0));
`;

export const HiddenDropdown = styled.div`
  display: none;
  z-index: 1;
  border-radius: 8px;
  justify-content: center;
  align-items: center;
  width: 24px;
  height: 24px;
  margin-right: 5px;

  &:hover {
    background-color: #ffffff;
  }
`;

export const KnowledgeBaseName = styled.span`
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  display: block;
`;
