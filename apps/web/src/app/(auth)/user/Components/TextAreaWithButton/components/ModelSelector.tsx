// TextAreaWithButton/components/ModelSelector.tsx
import { CheckOutlined, DownOutlined, RobotOutlined } from "@ant-design/icons";
import { Dropdown, Tooltip } from "antd";
import React, { useMemo, useState } from "react";
import { AdminIcon } from "src/icons/tinyGarlicIcon";
import styled, { css } from "styled-components";

import { LeftButtonGroup, SearchButton } from "../styles";
import { OptionType } from "../types";

// ─── Helpers ─────────────────────────────────────────────────────────────────

/** 从 label 中取纯字符串，用于 trigger 显示 */
function getLabelString(opt: OptionType): string {
  if (typeof opt.label === "string") return opt.label;
  return opt.value;
}

// ─── Styled Components ───────────────────────────────────────────────────────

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

const TriggerIcon = styled.div`
  flex-shrink: 0;
  width: 18px;
  height: 18px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 14px;

  img {
    width: 18px;
    height: 18px;
    object-fit: cover;
    border-radius: 3px;
  }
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
  padding: 6px 0;
  min-width: 220px;
  max-width: 360px;
  max-height: 320px;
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

const PanelTitle = styled.div`
  padding: 6px 14px 4px;
  font-size: 11px;
  color: #b0b8c8;
  letter-spacing: 0.4px;
  user-select: none;
`;

const ModelItem = styled.div<{ $active: boolean }>`
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 8px 14px;
  cursor: pointer;
  background: ${({ $active }) => ($active ? "#f0f7ff" : "transparent")};
  transition: background 0.12s;

  &:hover {
    background: ${({ $active }) => ($active ? "#e4f0fc" : "#f5f7fa")};
  }
`;

const ModelIconWrap = styled.div`
  flex-shrink: 0;
  width: 32px;
  height: 32px;
  border-radius: 8px;
  background: #f0f4fa;
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
  font-size: 16px;
  color: #4a82ea;

  img {
    width: 100%;
    height: 100%;
    object-fit: cover;
  }
`;

const ModelInfo = styled.div`
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 1px;
`;

const ModelName = styled.span<{ $active: boolean }>`
  font-size: 13px;
  font-weight: ${({ $active }) => ($active ? 500 : 400)};
  color: ${({ $active }) => ($active ? "#4a82ea" : "#262626")};
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  line-height: 1.4;
`;

const ModelDesc = styled.span`
  font-size: 11px;
  color: #9aa3b0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  line-height: 1.4;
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
  cancelTemplate: () => void;
}

export const ModelSelector: React.FC<ModelSelectorProps> = ({
  selectOptions,
  selectValue,
  onModelChange,
  isKnowledgeSearch,
  setIsKnowledgeSearch,
  hasKnowledgeBase,
  showReport,
  cancelTemplate,
}) => {
  const [open, setOpen] = useState(false);

  const selectedOption = useMemo(
    () => selectOptions.find((o) => o.value === selectValue),
    [selectOptions, selectValue],
  );

  // 不再回退到原始 selectValue：当前 selectValue 不在可用列表时，
  // 说明该模型已被下线，应给出"请选择模型"的明确提示，避免在 trigger 上展示已下线模型名。
  const displayLabel = selectedOption ? getLabelString(selectedOption) : "请选择模型";

  const dropdownContent = (
    <DropdownPanel>
      <PanelTitle>选择模型</PanelTitle>
      {selectOptions.length === 0 ? (
        <EmptyTip>暂无可用模型</EmptyTip>
      ) : (
        selectOptions.map((opt) => {
          const isActive = opt.value === selectValue;
          const nameStr = getLabelString(opt);

          return (
            <ModelItem
              key={opt.value}
              $active={isActive}
              onClick={() => {
                onModelChange(opt.value);
                setOpen(false);
              }}
            >
              {/* 图标 */}
              <ModelIconWrap>
                {opt.icon
                  ? <img src={opt.icon} alt={nameStr} />
                  : <RobotOutlined />
                }
              </ModelIconWrap>

              {/* 名称 + 简介 */}
              <ModelInfo>
                <Tooltip
                  title={nameStr.length > 20 ? nameStr : undefined}
                  placement="right"
                  mouseEnterDelay={0.5}
                >
                  <ModelName $active={isActive}>{nameStr}</ModelName>
                </Tooltip>
                {opt.desc && (
                  <Tooltip
                    title={opt.desc.length > 24 ? opt.desc : undefined}
                    placement="right"
                    mouseEnterDelay={0.5}
                  >
                    <ModelDesc>{opt.desc}</ModelDesc>
                  </Tooltip>
                )}
              </ModelInfo>

              {isActive && <ActiveCheck />}
            </ModelItem>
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
            title={displayLabel.length > 16 ? displayLabel : undefined}
            placement="top"
            mouseEnterDelay={0.8}
          >
            <TriggerButton $open={open}>
              <TriggerIcon>
                {selectedOption?.icon
                  ? <img src={selectedOption.icon} alt={displayLabel} />
                  : <RobotOutlined />
                }
              </TriggerIcon>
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
            onClick={() => {
              if (!isKnowledgeSearch) {
                cancelTemplate();
              }
              setIsKnowledgeSearch(!isKnowledgeSearch);
            }}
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
