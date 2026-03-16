"use client";
import { Layout } from "antd";
import React from "react";

import { ClientLayout } from "./clientLayout";
import { ServerClientProvider } from "./ServerClientProvider";

const { Content, Footer } = Layout;

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html style={{ height: "100%" }}>
      <head>
        <title>小蒜</title>
        <meta
          name="viewport"
          content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no"
        />
        <link
          href="https://fonts.googleapis.com/css2?family=Noto+Sans+SC:wght@400;500;700&display=swap"
          rel="stylesheet"
        />
      </head>
      {/* ✅ body 固定视口高度，禁止整页滚动 */}
      <body style={{ margin: "0px", height: "100%", overflow: "hidden" }}>
        <ServerClientProvider>
          <ClientLayout>
            <Layout style={{ height: "100%" }}>
              <Content
                style={{
                  display: "flex",
                  flexDirection: "column",
                  // ✅ 撑满剩余高度
                  flex: 1,
                  overflow: "hidden",
                  height: "100%",
                }}
              >
                {children}
              </Content>
              <Footer style={{ textAlign: "center", background: "#fff" }}>
                小蒜 ©{new Date().getFullYear()}
              </Footer>
            </Layout>
          </ClientLayout>
        </ServerClientProvider>
      </body>
    </html>
  );
}
