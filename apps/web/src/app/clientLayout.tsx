// clientLayout.tsx
"use client";

import { legacyLogicalPropertiesTransformer, StyleProvider } from "@ant-design/cssinjs";
import { QueryClient } from "@tanstack/react-query";
import { usePathname } from "next/navigation";
import { AntdConfigProvider } from "src/components/layout/AntdConfigProvider";
import { DarkModeProvider } from "src/components/layout/DarkModeProvider";
import { ErrorBoundary } from "src/components/layout/ErrorBoundary";
import { GlobalStyle } from "src/components/layout/globalStyle";
import { AntdStyleRegistry } from "src/components/layout/styleRegistry/AntdRegistry";
import StyledComponentsRegistry from "src/components/layout/styleRegistry/StyledComponentsRegistry";
import { ServerErrorPage } from "src/components/SeverErrorPage";
import { createTrpcClient, trpc } from "src/server/trpc/api";

const DEFAULT_PRIMARY_COLOR = "#003eb3";

export function ClientLayout(props: { children: React.ReactNode }) {
  const pathname = usePathname();

  const client = createTrpcClient();

  return (
    <StyleProvider hashPriority="high" transformers={[legacyLogicalPropertiesTransformer]}>
      <StyledComponentsRegistry>
        <AntdStyleRegistry>
          <trpc.Provider client={client} queryClient={new QueryClient()}>
            <body style={{ margin:"0px" }}>
              <DarkModeProvider>
                <AntdConfigProvider color={DEFAULT_PRIMARY_COLOR}>
                  <GlobalStyle />
                  <ErrorBoundary Component={ServerErrorPage} pathname={pathname ?? ""}>
                    {props.children}
                  </ErrorBoundary>
                </AntdConfigProvider>
              </DarkModeProvider>
            </body>
          </trpc.Provider>
        </AntdStyleRegistry>
      </StyledComponentsRegistry>
    </StyleProvider>
  );
}
