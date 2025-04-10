"use client";

import { Result } from "antd";
import { PropsWithChildren } from "react";
import { useUserStore } from "src/store/userStore";
import styled from "styled-components";

export default function Layout({ children }: PropsWithChildren) {
  const { role } = useUserStore(); // 从 zustand 获取用户信息

  // 未通过鉴权
  if (role !== "LIBRARY_ADMIN" && role !== "ADMIN") {
    // 如果用户角色不是 LIBRARY_ADMIN 或 ADMIN，则显示 403 页面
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

  // 如果通过鉴权，渲染子组件
  return <>{children}</>;
}

// 样式
const UnauthorizedContainer = styled.div`
  display: flex;
  justify-content: center;
  align-items: center;
  height: calc(100vh - 140px); /* 占满屏幕高度 */;
`;
