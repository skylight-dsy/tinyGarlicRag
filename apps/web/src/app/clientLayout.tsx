// clientLayout.tsx
"use client";

import { legacyLogicalPropertiesTransformer, StyleProvider } from "@ant-design/cssinjs";
import { QueryClient } from "@tanstack/react-query";
import { httpBatchLink } from "@trpc/client";
import { usePathname } from "next/navigation";
import { AntdConfigProvider } from "src/components/layout/AntdConfigProvider";
import { ErrorBoundary } from "src/components/layout/ErrorBoundary";
import { GlobalStyle } from "src/components/layout/globalStyle";
import { AntdStyleRegistry } from "src/components/layout/styleRegistry/AntdRegistry";
import StyledComponentsRegistry from "src/components/layout/styleRegistry/StyledComponentsRegistry";
import { ServerErrorPage } from "src/components/SeverErrorPage";
import { createTrpcClient, trpc } from "src/server/trpc/api";
import SuperJSON from "superjson";

export const DEFAULT_PRIMARY_COLOR = process.env.NEXT_PUBLIC_PRIMARY_COLOR || "#1890ff";
export const ICON_COLOR = process.env.NEXT_PUBLIC_ICON_COLOR || "rgba(201, 227, 255, 0.4)";
export const DEFAULT_BACKGROUND_COLOR = process.env.NEXT_PUBLIC_BACKGROUND_COLOR || "rgba(230, 243, 255, 0.4)";
export const ICON_COLOR_HOVER = process.env.NEXT_PUBLIC_ICON_COLOR_HOVER || "rgba(201, 227, 255, 0.8)";

export function ClientLayout(props: { children: React.ReactNode }) {
  const pathname = usePathname();

  // 添加错误处理
  let client;
  try {
    console.log("Creating TRPC client in ClientLayout");
    client = createTrpcClient();
  } catch (error) {
    console.error("Failed to create TRPC client:", error);
    // 创建一个默认客户端作为后备
    client = trpc.createClient({
      links: [
        httpBatchLink({
          url: "/api/trpc", // 使用默认路径
        }),
      ],
      transformer: SuperJSON,
    });
  }

  return (
    <StyleProvider hashPriority="high" transformers={[legacyLogicalPropertiesTransformer]}>
      <StyledComponentsRegistry>
        <AntdStyleRegistry>
          <trpc.Provider client={client} queryClient={new QueryClient()}>
            <body style={{ margin:"0px" }}>
              <AntdConfigProvider color={DEFAULT_PRIMARY_COLOR}>
                <GlobalStyle />
                <ErrorBoundary Component={ServerErrorPage} pathname={pathname ?? ""}>
                  {props.children}
                </ErrorBoundary>
              </AntdConfigProvider>
            </body>
          </trpc.Provider>
        </AntdStyleRegistry>
      </StyledComponentsRegistry>
    </StyleProvider>
  );
}
