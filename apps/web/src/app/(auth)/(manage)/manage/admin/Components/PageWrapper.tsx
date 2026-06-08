import { Button, ConfigProvider } from "antd";
import React from "react";
import styled from "styled-components";

interface PageWrapperProps {
  title: string;
  after?: React.ReactNode;
  rightExtra?: React.ReactNode;
  rightButton?: RightButton;
  children: React.ReactNode;
}

interface RightButton {
  content: string;
  icon: React.ReactNode;
  onClick: () => void;
}

const THEME_CONFIG = {
  components: {
    Input: { borderRadius: 10 },
    Select: { borderRadius: 10 },
    DatePicker: { borderRadius: 10 },
    Table: { headerBg: "rgba(230, 243, 255, 0.4)" },
  },
};

const WAVE_CONFIG = { disabled: true };

const PageWrapper: React.FC<PageWrapperProps> = ({ title, after, rightExtra, rightButton, children }) => {
  return (
    <ConfigProvider
      theme={THEME_CONFIG}
      wave={WAVE_CONFIG}
    >
      {/*
        ✅ 不需要 height: 100% 和 overflowY: auto
        内容自然撑开，body 负责滚动
      */}
      <div style={{ backgroundColor: "#ffffff" }}>
        <Header>
          <TitleWrapper>
            <span>{title}</span>
            {after}
          </TitleWrapper>
          <RightActions>
            {rightExtra}
            {rightButton && (
              <Button type="primary" icon={rightButton.icon} onClick={rightButton.onClick}>
                {rightButton.content}
              </Button>
            )}
          </RightActions>
        </Header>
        <Content>
          {children}
        </Content>
      </div>
    </ConfigProvider>
  );
};

const Header = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  height: 85px;
  margin: 0;
  padding: 0 70px;
  font-size: 20px;
  color: #141414;
`;

const TitleWrapper = styled.div`
  display: flex;
  align-items: center;
`;

const RightActions = styled.div`
  display: flex;
  align-items: center;
  gap: 12px;
`;

const Content = styled.div`
  padding: 20px 70px 40px 70px;

  &&& {
    .ant-input-clear-icon,
    .ant-select-arrow,
    .ant-picker-separator,
    .ant-picker-suffix,
    .ant-select-clear,
    .ant-picker-clear {
      color: ${({ theme }) => theme.token.colorPrimary};
      &:hover {
        color: ${({ theme }) => theme.token.colorPrimary};
      }
    }
    .ant-table-wrapper table {
      overflow: hidden;
      border-radius: 12px;
      border-top: 1px solid #ECECEC;
      border-left: 1px solid #ECECEC;
      border-right: 1px solid #ECECEC;
    }
  }
`;

export default PageWrapper;
