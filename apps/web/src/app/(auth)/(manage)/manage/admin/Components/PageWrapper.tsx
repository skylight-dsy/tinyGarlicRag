import { Button, ConfigProvider } from "antd";
import React from "react";
import styled from "styled-components";

interface PageWrapperProps {
  title: string;
  rightButton?: RightButton;
  children: React.ReactNode;
}

interface RightButton {
  content: string;
  icon: React.ReactNode;
  onClick: () => void;
}

const PageWrapper: React.FC<PageWrapperProps> = ({ title, rightButton, children }) => {

  return (
    <ConfigProvider
      theme={{
        components: {
          Input: {
            borderRadius: 10,
          },
          Select: {
            borderRadius: 10,
          },
          DatePicker: {
            borderRadius: 10,
          },
          Table: {
            headerBg: "rgba(230, 243, 255, 0.4)",
          },
        },
      }}
    >
      <div style={{ backgroundColor: "#ffffff" }}>
        <Header>
          {title}
          {rightButton && (
            <Button type="primary" icon={rightButton.icon} onClick={rightButton.onClick}>
              {rightButton.content}
            </Button>
          )}
        </Header>
        <Content>
          {children}
        </Content>
      </div>
    </ConfigProvider>
  );
};

const Header = styled.h2`
  display: flex;
  justify-content: space-between;
  align-items: center;
  height: 85px;
  margin: 0;
  padding: 0 70px;
  border-bottom: 1px solid #D9D9D9;
  font-size: 16px;
  color: ${({ theme }) => theme.token.colorPrimary};
`;

const Content = styled.div`
  padding: 25px 70px;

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
