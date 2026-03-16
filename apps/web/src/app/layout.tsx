"use client";
import { Layout } from "antd";
// import { usePathname } from "next/navigation";
import React, { useEffect, useState } from "react";

// import Header from "src/components/tinyGarlic/Header";
import { ClientLayout } from "./clientLayout";
import { ServerClientProvider } from "./ServerClientProvider";

const { Content, Footer } = Layout;

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {

  return (
    <html>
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
      <body style={{ margin:"0px" ,overflowY:"auto" }}>
        <ServerClientProvider>
          <ClientLayout>
            <Layout>
              {/* {!hideHeaderPaths.includes(currentPath) && <Header />} */}
              <Content style={{ display: "flex", flexDirection: "column" }}>
                {children}
              </Content>
              <Footer style={{ textAlign: "center", background:"#fff" }}>小蒜 ©{new Date().getFullYear()}</Footer>
            </Layout>
          </ClientLayout>
        </ServerClientProvider>
      </body>
    </html>
  );
}
