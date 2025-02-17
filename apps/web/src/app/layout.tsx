"use client";
import { Layout } from "antd";
import { usePathname } from "next/navigation";
import React from "react";
import Header from "src/components/tinyGarlic/Header";

import { ClientLayout } from "./clientLayout";
import { ServerClientProvider } from "./ServerClientProvider";

const { Content, Footer } = Layout;

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const currentPath = usePathname() || ""; // 获取当前路径

  // 不显示 Header 的路径
  const hideHeaderPaths = ["/login", "/logon","/init"];

  return (
    <html>
      <body style={{ margin:"0px" ,overflowY:"auto",height: "100%" }}>
        <ServerClientProvider>
          <ClientLayout>
            <Layout style={{ minHeight: "100vh" }}>
              {!hideHeaderPaths.includes(currentPath) && <Header />}
              <Content style={{ display: "flex", flexDirection: "column" }}>
                {children}
              </Content>
              <Footer style={{ textAlign: "center" }}>未名小蒜 ©{new Date().getFullYear()}</Footer>
            </Layout>
          </ClientLayout>
        </ServerClientProvider>
      </body>
    </html>
  );
}
