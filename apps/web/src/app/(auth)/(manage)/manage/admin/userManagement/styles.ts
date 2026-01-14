// UserManagement/styles.ts

import { Checkbox, Radio } from "antd";
import styled from "styled-components";

import { PRIMARY_COLOR } from "./constants";

// 主内容区包装器 - 包含左侧树和右侧内容
export const ContentWrapper = styled.div`
  display: flex;
  height: calc(100vh - 85px - 40px);
  margin: -20px -70px -20px 0;
  overflow: hidden;
`;

// 右侧主内容区
export const MainContent = styled.div`
  flex: 1;
  display: flex;
  flex-direction: column;
  min-width: 0;
  padding: 24px 32px;
  overflow: hidden;
`;

// 用户卡片网格 - 可滚动区域
export const UserGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(340px, 1fr));
  gap: 18px;
  flex: 1;
  overflow-y: auto;
  padding-right: 8px;
  padding-bottom: 20px;
  align-content: start; /* 确保卡片从顶部开始排列 */
  align-items: start; /* ✅ 添加这行，确保每个卡片从顶部对齐 */

  /* 自定义滚动条样式 */
  &::-webkit-scrollbar {
    width: 6px;
  }
  &::-webkit-scrollbar-track {
    background: #f1f1f1;
    border-radius: 3px;
  }
  &::-webkit-scrollbar-thumb {
    background: #c1c1c1;
    border-radius: 3px;
    &:hover {
      background: #a8a8a8;
    }
  }
`;

// 修复 UserCardStyled 样式
export const UserCardStyled = styled.div<{ $checked: boolean; enabled: boolean }>`
  ${({ enabled }) =>
    !enabled &&
    `
    & * {
      color: #c7c7c7 !important;
    }
    & .ant-tag {
      opacity: 0 !important;
    }
  `}
  border-radius: 14px;
  border: 2px solid ${({ $checked }) => ($checked ? "#1890ff" : "#f0f0f0")};
  background: ${({ $checked }) => ($checked ? "#f6fbff" : "#fff")};
  box-shadow: none;
  transition: border-color 0.2s, background 0.2s;
  cursor: pointer;
  padding: 16px 18px 8px 18px;
  /* ✅ 移除 min-height 和 height，让卡片完全自适应内容 */

  &:hover {
    border-color: #1890ff;
    background: #f6fbff;
  }
`;

export const CheckCircle = styled.span<{ $checked: boolean }>`
  display: inline-block;
  width: 18px;
  height: 18px;
  border: 2px solid ${({ $checked }) => ($checked ? "#1890ff" : "#d9d9d9")};
  border-radius: 50%;
  background: ${({ $checked }) => ($checked ? "#1890ff" : "#fff")};
  box-sizing: border-box;
  position: relative;
  transition: border 0.2s, background 0.2s;
  flex-shrink: 0;
  &::after {
    content: "";
    display: ${({ $checked }) => ($checked ? "block" : "none")};
    width: 8px;
    height: 8px;
    background: #fff;
    border-radius: 50%;
    position: absolute;
    left: 3px;
    top: 3px;
  }
`;

export const FilterRadioGroup = styled.div`
  display: flex;
  align-items: center;
  margin-bottom: 20px;
  flex-shrink: 0;
  && .ant-radio-group {
    display: flex;
    gap: 5px;
    .ant-radio-button-wrapper::before {
      content: none;
    }
  }
`;

export const StyledRadioButton = styled(Radio.Button)`
  && {
    height: 32px;
    padding: 0px;
    border-radius: 8px !important;
    border: 1px solid #e3e7ed !important;
    background: #fff !important;
    color: #595959 !important;
    font-size: 14px;
    font-weight: 400;
    margin-right: 8px;
    transition: all 0.2s;
    text-align: center;

    &.ant-radio-button-wrapper-checked {
      background: ${PRIMARY_COLOR} !important;
      color: #fff !important;
      border-color: ${PRIMARY_COLOR} !important;
      z-index: 1;
    }
    &:not(.ant-radio-button-wrapper-checked):hover {
      color: ${PRIMARY_COLOR} !important;
      border-color: ${PRIMARY_COLOR} !important;
      background: #fff !important;
    }
    &:last-child {
      margin-right: 0;
    }
  }
`;

export const StyledButtonGroup = styled.div`
  display: flex;
  justify-content: end;
`;

export const ActionBar = styled.div`
  display: flex;
  justify-content: space-between;
  margin-bottom: 16px;
  flex-shrink: 0;
`;

export const BatchActionBar = styled.div<{ length: number }>`
  display: ${({ length }) => (length > 0 ? "flex" : "none")};
  height: 32px;
  gap: 16px;
`;

export const StyledCheckbox = styled(Checkbox)`
  &&& {
    align-items: center;
    border: 1px solid #d9d9d9;
    border-radius: 8px;
    padding: 0 2px 0 10px;
  }
`;

export const SearchBarWrapper = styled.div`
  display: flex;
  align-items: center;
  margin-bottom: 15px;
  flex-shrink: 0;
`;
