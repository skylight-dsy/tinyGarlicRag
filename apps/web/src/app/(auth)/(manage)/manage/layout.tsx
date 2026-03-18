"use client";

import { Result } from "antd";
import { PropsWithChildren } from "react";
import { useUserStore } from "src/store/userStore";
import styled from "styled-components";

export default function Layout({ children }: PropsWithChildren) {
  const { role } = useUserStore();

  if (role !== "ADMIN") {
    return (
      <UnauthorizedContainer>
        <Result
          status="403"
          title="403"
          subTitle="抱歉，您无权访问此页面。"
        />
      </UnauthorizedContainer>
    );
  }

  // ✅ 只传递高度，不设置 overflow，让 PageWrapper 自己滚动
  return (
    <div style={{ height: "100%" }}>
      {children}
    </div>
  );
}

const UnauthorizedContainer = styled.div`
  display: flex;
  justify-content: center;
  align-items: center;
  height: calc(100vh - 140px);
`;
