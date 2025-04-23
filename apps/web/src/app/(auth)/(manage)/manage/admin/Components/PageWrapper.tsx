import { ConfigProvider, theme } from "antd";
import React from "react";
import styled from "styled-components";

interface PageWrapperProps {
  title: string;
  children: React.ReactNode;
}

const PageWrapper: React.FC<PageWrapperProps> = ({ title, children }) => {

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
        <StyledTitle>
          {title}
        </StyledTitle>
        <StyledContent>
          {children}
        </StyledContent>
      </div>
    </ConfigProvider>
  );
};

const StyledTitle = styled.h2`
  margin: 0;
  padding: 30px 70px;
  border-bottom: 1px solid #D9D9D9;
  font-size: 16px;
  color: ${({ theme }) => theme.token.colorPrimary};
`;

const StyledContent = styled.div`
  padding: 25px 70px;

  &&& .ant-input-clear-icon,
  &&& .ant-select-arrow,
  &&& .ant-picker-separator,
  &&& .ant-picker-suffix,
  &&& .ant-select-clear,
  &&& .ant-picker-clear,
   {
    color: ${({ theme }) => theme.token.colorPrimary};

    &:hover {
      color: ${({ theme }) => theme.token.colorPrimary};
    }
  }
`;

export default PageWrapper;
