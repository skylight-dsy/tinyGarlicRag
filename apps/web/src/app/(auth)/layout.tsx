"use client";

import { PropsWithChildren } from "react";
import Header from "src/components/Header";
import styled from "styled-components";

export default function Layout({ children }: PropsWithChildren) {
  return (
    // ✅ 撑满高度，Header 固定 64px，内容区占剩余高度
    <Wrapper>
      <Header />
      <PageContent>
        {children}
      </PageContent>
    </Wrapper>
  );
}

const Wrapper = styled.div`
  display: flex;
  flex-direction: column;
  height: 100%;
  padding-top: 64px;
`;

// ✅ 占满 Header 以下的剩余高度，各页面在这里决定是否滚动
const PageContent = styled.div`
  flex: 1;
  min-height: 0;
  overflow: hidden;
`;
