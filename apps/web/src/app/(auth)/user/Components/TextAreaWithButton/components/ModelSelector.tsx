// TextAreaWithButton/components/ModelSelector.tsx
import { ConfigProvider, Tooltip } from "antd";
import React from "react";
import { AdminIcon } from "src/icons/tinyGarlicIcon";

import { LeftButtonGroup, SearchButton,StyledSelect } from "../styles";
import { OptionType } from "../types";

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
  return (
    <ConfigProvider
      theme={{
        components: {
          Select: {
            selectorBg: "#e6f1fc",
            optionSelectedColor: "#4A82EA",
          },
        },
      }}
    >
      <LeftButtonGroup>
        {selectOptions.length > 0 && (
          <StyledSelect
            value={selectValue || undefined}
            options={selectOptions}
            placeholder="请选择模型"
            onChange={(value) => onModelChange(value as string)}
            optionLabelProp="label"
          />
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
    </ConfigProvider>
  );
};
