"use client";

import { Result } from "antd";
import { PropsWithChildren } from "react";
import { useUserStore } from "src/store/userStore";
import styled from "styled-components";

export default function Layout({ children }: PropsWithChildren) {
  const { role } = useUserStore();

  if (role !== "LIBRARY_ADMIN" && role !== "ADMIN") {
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

  // ✅ 不需要固定高度，内容自然撑开，body 负责滚动
  return <>{children}</>;
}

const UnauthorizedContainer = styled.div`
  display: flex;
  justify-content: center;
  align-items: center;
  height: calc(100vh - 140px);
`;
