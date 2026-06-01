import { Button } from "antd";
import { DEFAULT_PRIMARY_COLOR } from "src/app/clientLayout";
import styled from "styled-components";

export const PRIMARY_COLOR = "#2597fe";

// ── Layout ────────────────────────────────────────────────────────────────────

export const PageWrapper = styled.div`
  display: flex;
  min-height: 100%;
  background: #fff;
`;

export const Sidebar = styled.div`
  width: 256px;
  background: #fafafa;
  padding: 24px;
  border-right: 1px solid #f0f0f0;
  flex-shrink: 0;
  align-self: flex-start;
  position: sticky;
  top: 0;
`;

export const ModelTitle = styled.div`
  padding-bottom: 16px;
  font-size: 16px;
  text-align: center;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  color: ${DEFAULT_PRIMARY_COLOR};
`;

export const SidebarTitle = styled.h2`
  font-size: 18px;
  font-weight: 600;
  color: #262626;
  margin-bottom: 24px;
  margin-top: 0;
`;

export const MenuList = styled.div`
  display: flex;
  flex-direction: column;
  gap: 16px;
`;

export const MenuSection = styled.div`
  display: flex;
  flex-direction: column;
  gap: 8px;
`;

export const SectionHeader = styled.div`
  font-size: 14px;
  font-weight: 600;
  color: #8c8c8c;
  margin-bottom: 8px;
  text-transform: uppercase;
  letter-spacing: 0.5px;
`;

export const MenuItem = styled.div<{ $active: boolean }>`
  padding: 12px 16px;
  border-radius: 8px;
  cursor: pointer;
  transition: all 0.2s;
  font-size: 14px;
  font-weight: 500;
  position: relative;

  ${({ $active }) => $active ? `
    background: #e6f7ff;
    color: ${PRIMARY_COLOR};
    border-left: 4px solid ${PRIMARY_COLOR};
    padding-left: 12px;
  ` : `
    color: #595959;
    &:hover {
      background: #f5f5f5;
      color: #262626;
    }
  `}
`;

export const MainContainer = styled.div`
  flex: 1;
  display: flex;
  flex-direction: column;
`;

export const ContentScrollArea = styled.div`
  flex: 1;
  padding: 24px;
`;

export const PageTitle = styled.h1`
  font-size: 24px;
  font-weight: 700;
  color: #262626;
  margin-bottom: 24px;
  margin-top: 0;
`;

export const StepsContainer = styled.div`
  margin-bottom: 32px;

  .ant-steps {
    .ant-steps-item-process .ant-steps-item-icon {
      background-color: ${PRIMARY_COLOR};
      border-color: ${PRIMARY_COLOR};
    }

    .ant-steps-item-finish .ant-steps-item-icon {
      background-color: ${PRIMARY_COLOR};
      border-color: ${PRIMARY_COLOR};
    }

    .ant-steps-item-finish .ant-steps-item-icon > .ant-steps-icon {
      color: #fff;
    }
  }
`;

export const ContentWrapper = styled.div`
  background: #fff;
  border-radius: 12px;
  border: 1px solid #f0f0f0;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.06);
`;

// ── Shared section primitives ─────────────────────────────────────────────────

export const ContentArea = styled.div`
  padding: 24px;
`;

export const SectionTitle = styled.h3`
  font-size: 18px;
  font-weight: 600;
  color: #262626;
  margin-bottom: 24px;
  margin-top: 0;
`;

export const SubTitle = styled.h4`
  font-size: 16px;
  font-weight: 500;
  color: #595959;
  margin-bottom: 20px;
  margin-top: 0;
`;

export const FormItem = styled.div`
  margin-bottom: 24px;
`;

export const Label = styled.div<{ required?: boolean }>`
  font-size: 14px;
  font-weight: 500;
  color: #262626;
  margin-bottom: 8px;

  ${({ required }) => required && `
    &::before {
      content: "*";
      color: #ff4d4f;
      margin-right: 4px;
    }
  `}
`;

// ── BasicInfo ─────────────────────────────────────────────────────────────────

export const TagContainer = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
`;

export const TagButton = styled.div<{ $selected: boolean }>`
  padding: 8px 16px;
  border-radius: 20px;
  border: 1px solid #d9d9d9;
  background: ${({ $selected }) => $selected ? PRIMARY_COLOR : "#fff"};
  color: ${({ $selected }) => $selected ? "#fff" : "#595959"};
  font-size: 14px;
  cursor: pointer;
  transition: all 0.2s;
  user-select: none;

  &:hover {
    border-color: ${PRIMARY_COLOR};
    ${({ $selected }) => !$selected && `color: ${PRIMARY_COLOR};`}
  }
`;

// ── AppInfo ───────────────────────────────────────────────────────────────────

export const PermissionItem = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 16px 0;
`;

export const PermissionLabel = styled.div`
  font-size: 16px;
  color: #262626;
  font-weight: 500;
`;

// ── LoadInfo ──────────────────────────────────────────────────────────────────

export const InputWithUnit = styled.div`
  display: flex;
  align-items: center;

  .ant-input {
    border-top-right-radius: 0 !important;
    border-bottom-right-radius: 0 !important;
    border-right: none !important;
  }

  .ant-input:focus {
    border-right: none !important;
    box-shadow: none !important;
  }
`;

export const Unit = styled.div`
  height: 32px;
  padding: 0 12px;
  background: #fafafa;
  border: 1px solid #d9d9d9;
  border-left: none;
  border-top-right-radius: 6px;
  border-bottom-right-radius: 6px;
  display: flex;
  align-items: center;
  color: #8c8c8c;
  font-size: 14px;
  line-height: 1;
`;

// ── UsageStats ────────────────────────────────────────────────────────────────

export const DateRangeRow = styled.div`
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 24px;
`;

export const DateLabel = styled.div`
  font-size: 14px;
  color: #595959;
`;

export const StatsPageHeader = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 24px;
  flex-wrap: wrap;
  gap: 12px;
`;

export const ChartsGrid = styled.div`
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 16px;

  @media (max-width: 900px) {
    grid-template-columns: 1fr;
  }
`;

export const ChartCard = styled.div`
  border: 1px solid #f0f0f0;
  border-radius: 8px;
  padding: 20px;
  background: #fff;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.04);
  display: flex;
  flex-direction: column;
`;

export const ChartCardHeader = styled.div`
  margin-bottom: 12px;
`;

export const ChartCardTitle = styled.div`
  font-size: 0.875rem;
  color: rgba(0, 0, 0, 0.88);
  margin-bottom: 6px;
`;

export const ChartCardAvg = styled.div`
  font-size: 1.05rem;
  font-weight: 700;
  color: rgba(0, 0, 0, 0.88);
`;

export const EmptyChart = styled.div`
  height: 180px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #bfbfbf;
  font-size: 14px;
`;

// ── EnableModel / Actions ─────────────────────────────────────────────────────

export const ActionButtonsContainer = styled.div`
  display: flex;
  flex-direction: column;
  gap: 16px;
`;

export const ActionButton = styled.div<{ $type: "enable" | "disable"; $isActive?: boolean }>`
  width: 100%;
  padding: 20px;
  border: 1px solid ${(props) => props.$isActive ? PRIMARY_COLOR : "#f0f0f0"};
  border-radius: 8px;
  background: #fff;
  cursor: pointer;
  transition: all 0.2s;

  &:hover {
    border-color: ${PRIMARY_COLOR};
    box-shadow: 0 2px 8px rgba(37, 151, 254, 0.1);
  }
`;

export const ActionButtonTitle = styled.div`
  font-size: 16px;
  font-weight: 600;
  color: #262626;
  margin-bottom: 4px;
`;

export const ActionButtonDesc = styled.div`
  font-size: 14px;
  color: #8c8c8c;
`;

// ── DeleteModel ───────────────────────────────────────────────────────────────

export const WarningBox = styled.div`
  border: 1px solid #ff4d4f;
  border-radius: 8px;
  padding: 20px;
  margin-bottom: 24px;
  background: #fff;
`;

export const WarningTitle = styled.div`
  font-size: 16px;
  font-weight: 600;
  color: #ff4d4f;
  margin-bottom: 8px;
`;

export const WarningDesc = styled.div`
  font-size: 14px;
  color: #8c8c8c;
  line-height: 1.5;
`;

export const DeleteButton = styled(Button)`
  background: #ff4d4f !important;
  border-color: #ff4d4f !important;
  color: #fff !important;
  height: 36px;
  padding: 0 16px;
  font-size: 14px;
  border-radius: 6px;

  &:hover {
    background: #ff7875 !important;
    border-color: #ff7875 !important;
    color: #fff !important;
  }
`;
