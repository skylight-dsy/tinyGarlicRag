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
  padding-right: 8px !important; /* ✅ 添加右边距 */
  border-radius: 8px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  cursor: pointer;
  transition: background-color 0.3s, color 0.3s;
  gap: 8px; /* ✅ 减小间距 */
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

// ✅ 修改：让 ConversationName 包含 loading 图标时不被挤压
export const ConversationName = styled.div`
  flex: 1;
  min-width: 0; /* ✅ 添加：允许收缩 */
  cursor: pointer;
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
  display: flex; /* ✅ 添加：使用 flex 布局 */
  align-items: center; /* ✅ 添加：垂直居中 */
  gap: 6px; /* ✅ 添加：文字和 loading 图标之间的间距 */
`;

export const SpanWithMask = styled.div`
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis; /* ✅ 添加：文字溢出显示省略号 */
  flex: 1; /* ✅ 添加：占据剩余空间 */
  min-width: 0; /* ✅ 添加：允许收缩 */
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
  flex-shrink: 0; /* ✅ 添加：不收缩 */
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
  display: flex; /* ✅ 修改：使用 flex 布局 */
  align-items: center; /* ✅ 添加：垂直居中 */
  gap: 6px; /* ✅ 添加：文字和 loading 图标之间的间距 */
`;

// ✅ 新增：Loading 图标容器样式
export const LoadingIndicator = styled.span`
  flex-shrink: 0; /* 不收缩 */
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 14px;
  height: 14px;
`;
