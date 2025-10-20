"use client";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { httpBatchLink, loggerLink } from "@trpc/react-query";
import { useState } from "react";
import { trpc } from "src/server/trpc/api";
import { joinWithUrl } from "src/utils/url";
import superjson from "superjson";

export function TrpcClientProvider(props: {
  baseUrl: string;
  basePath: string;
  children: React.ReactNode
}) {
  // 添加详细的日志
  console.log("=== TrpcClientProvider Debug ===");
  console.log("props.baseUrl:", props.baseUrl, "type:", typeof props.baseUrl);
  console.log("props.basePath:", props.basePath, "type:", typeof props.basePath);
  console.log("Is Server:", typeof window === "undefined");

  const [queryClient] = useState(() => new QueryClient());

  const [trpcClient] = useState(() => {
    // 确保所有值都是字符串
    const safeBaseUrl = String(props.baseUrl || "");
    const safeBasePath = String(props.basePath || "");

    console.log("safeBaseUrl:", safeBaseUrl, "type:", typeof safeBaseUrl);
    console.log("safeBasePath:", safeBasePath, "type:", typeof safeBasePath);

    // 规范化 basePath
    const normalizedBasePath =
      !safeBasePath || safeBasePath === "/" || safeBasePath === "0"
        ? ""
        : safeBasePath;

    console.log("normalizedBasePath:", normalizedBasePath, "type:", typeof normalizedBasePath);

    // 构建 URL
    const buildUrl = () => {
      let url = "";
      try {
        if (typeof window === "undefined") {
          // 服务端
          console.log("Building server URL with:", safeBaseUrl, normalizedBasePath, "/api/trpc");
          url = joinWithUrl(safeBaseUrl, normalizedBasePath, "/api/trpc");
          console.log("Server URL result:", url);
        } else {
          // 客户端
          if (!normalizedBasePath) {
            url = "/api/trpc";
          } else {
            const base = normalizedBasePath.endsWith("/")
              ? normalizedBasePath.slice(0, -1)
              : normalizedBasePath;
            url = `${base}/api/trpc`;
          }
          console.log("Client URL result:", url);
        }
      } catch (error) {
        console.error("Error building URL:", error);
        // 返回默认值
        url = "/api/trpc";
      }
      return url;
    };

    const finalUrl = buildUrl();
    console.log("Final URL for TRPC:", finalUrl);

    return trpc.createClient({
      links: [
        loggerLink({
          enabled: () => process.env.NODE_ENV === "development",
        }),
        httpBatchLink({
          url: finalUrl,
        }),
      ],
      transformer: superjson,
    });
  });

  return (
    <trpc.Provider client={trpcClient} queryClient={queryClient}>
      <QueryClientProvider client={queryClient}>
        {props.children}
      </QueryClientProvider>
    </trpc.Provider>
  );
}
