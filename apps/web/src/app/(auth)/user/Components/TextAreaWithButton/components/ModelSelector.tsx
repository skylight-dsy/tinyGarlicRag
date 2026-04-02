// TextAreaWithButton/components/ModelSelector.tsx
import { CheckOutlined, DownOutlined, RobotOutlined } from "@ant-design/icons";
import { Dropdown, Tooltip } from "antd";
import React, { useMemo, useState } from "react";
import { AdminIcon } from "src/icons/tinyGarlicIcon";
import styled, { css } from "styled-components";

import { LeftButtonGroup, SearchButton } from "../styles";
import { OptionType } from "../types";

// ─── Styled Components ──────────────────────────────────────────────────────

const TriggerButton = styled.div<{ $open: boolean }>`
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 5px 10px 5px 9px;
  border-radius: 20px;
  background: #e6f1fc;
  color: #4a82ea;
  cursor: pointer;
  font-size: 13px;
  font-weight: 500;
  max-width: 200px;
  min-width: 0;
  transition: background 0.18s, box-shadow 0.18s;
  user-select: none;
  border: 1.5px solid transparent;

  ${({ $open }) =>
    $open &&
    css`
      background: #d6eafc;
      border-color: #4a82ea40;
      box-shadow: 0 2px 8px rgba(74, 130, 234, 0.14);
    `}

  &:hover {
    background: #d6eafc;
  }
`;

const TriggerModelIcon = styled(RobotOutlined)`
  flex-shrink: 0;
  font-size: 14px;
`;

const TriggerLabel = styled.span`
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  max-width: 140px;
  line-height: 1.4;
`;

const TriggerChevron = styled.span<{ $open: boolean }>`
  flex-shrink: 0;
  font-size: 10px;
  opacity: 0.65;
  transition: transform 0.18s;
  transform: ${({ $open }) => ($open ? "rotate(180deg)" : "rotate(0deg)")};
  display: flex;
  align-items: center;
`;

const DropdownPanel = styled.div`
  background: #fff;
  border-radius: 12px;
  box-shadow: 0 6px 24px rgba(0, 0, 0, 0.1), 0 1px 4px rgba(0, 0, 0, 0.06);
  border: 1px solid #efefef;
  padding: 5px 0;
  min-width: 180px;
  max-width: 340px;
  max-height: 280px;
  overflow-y: auto;

  &::-webkit-scrollbar {
    width: 4px;
  }
  &::-webkit-scrollbar-thumb {
    background: #dde3ec;
    border-radius: 2px;
  }
  &::-webkit-scrollbar-track {
    background: transparent;
  }
`;

const ModelItem = styled.div<{ $active: boolean }>`
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 14px;
  cursor: pointer;
  font-size: 13px;
  color: ${({ $active }) => ($active ? "#4a82ea" : "#262626")};
  background: ${({ $active }) => ($active ? "#f0f7ff" : "transparent")};
  font-weight: ${({ $active }) => ($active ? 500 : 400)};
  transition: background 0.12s;

  &:hover {
    background: ${({ $active }) => ($active ? "#e4f0fc" : "#f5f7fa")};
  }
`;

const ModelItemLabel = styled.span`
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
`;

const ActiveCheck = styled(CheckOutlined)`
  flex-shrink: 0;
  font-size: 11px;
  color: #4a82ea;
`;

const EmptyTip = styled.div`
  padding: 16px 14px;
  font-size: 13px;
  color: #bfbfbf;
  text-align: center;
`;

// ─── Component ───────────────────────────────────────────────────────────────

interface ModelSelectorProps {
  selectOptions: OptionType[];
  selectValue: string;
  onModelChange: (value: string) => void;
  isKnowledgeSearch: boolean;
  setIsKnowledgeSearch: (value: boolean) => void;
  hasKnowledgeBase: boolean;
  showReport: boolean;
}

export const ModelSelector: React.FC<ModelSelectorProps> = ({
  selectOptions,
  selectValue,
  onModelChange,
  isKnowledgeSearch,
  setIsKnowledgeSearch,
  hasKnowledgeBase,
  showReport,
}) => {
  const [open, setOpen] = useState(false);

  const selectedOption = useMemo(
    () => selectOptions.find((o) => o.value === selectValue),
    [selectOptions, selectValue],
  );

  const displayLabel = selectedOption?.label ?? selectValue ?? "请选择模型";

  const dropdownContent = (
    <DropdownPanel>
      {selectOptions.length === 0 ? (
        <EmptyTip>暂无可用模型</EmptyTip>
      ) : (
        selectOptions.map((opt) => {
          const isActive = opt.value === selectValue;
          const labelStr = typeof opt.label === "string" ? opt.label : undefined;
          const needTooltip = labelStr !== undefined && labelStr.length > 22;

          return (
            <Tooltip
              key={opt.value}
              title={needTooltip ? labelStr : undefined}
              placement="right"
              mouseEnterDelay={0.5}
            >
              <ModelItem
                $active={isActive}
                onClick={() => {
                  onModelChange(opt.value);
                  setOpen(false);
                }}
              >
                <ModelItemLabel>{opt.label}</ModelItemLabel>
                {isActive && <ActiveCheck />}
              </ModelItem>
            </Tooltip>
          );
        })
      )}
    </DropdownPanel>
  );

  return (
    <LeftButtonGroup>
      {selectOptions.length > 0 && (
        <Dropdown
          open={open}
          onOpenChange={setOpen}
          dropdownRender={() => dropdownContent}
          trigger={["click"]}
          placement="topLeft"
        >
          <Tooltip
            title={
              typeof displayLabel === "string" && displayLabel.length > 16
                ? displayLabel
                : undefined
            }
            placement="top"
            mouseEnterDelay={0.8}
          >
            <TriggerButton $open={open}>
              <TriggerModelIcon />
              <TriggerLabel>{displayLabel}</TriggerLabel>
              <TriggerChevron $open={open}>
                <DownOutlined />
              </TriggerChevron>
            </TriggerButton>
          </Tooltip>
        </Dropdown>
      )}

      {!showReport && (
        <Tooltip title={hasKnowledgeBase ? "" : "当前系统没有分配给您智能体"}>
          <SearchButton
            type="text"
            onClick={() => setIsKnowledgeSearch(!isKnowledgeSearch)}
            icon={<AdminIcon />}
            $pressed={isKnowledgeSearch}
            $isDarkMode={false}
            $isMobile={false}
            disabled={!hasKnowledgeBase}
          >
            搜索智能体
          </SearchButton>
        </Tooltip>
      )}
    </LeftButtonGroup>
  );
};
