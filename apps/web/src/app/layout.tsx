"use client";
import { usePathname } from "next/navigation";
import React from "react";
import Header from "src/components/tinyGarlic/Header";

import { ClientLayout } from "./clientLayout";
import { ServerClientProvider } from "./ServerClientProvider";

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
            {/* 如果当前路径不在 hideHeaderPaths 数组中，则显示 Header */}
            {!hideHeaderPaths.includes(currentPath) && <Header />}
            {children}
          </ClientLayout>
        </ServerClientProvider>
      </body>
    </html>
  );
}
