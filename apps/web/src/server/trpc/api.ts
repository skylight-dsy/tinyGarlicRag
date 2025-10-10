import { httpBatchLink } from "@trpc/client";
import { createTRPCReact } from "@trpc/react-query";
import { useRouter } from "next/navigation";
import { join } from "path";
import { BASE_PATH } from "src/utils/processEnv";
import SuperJSON from "superjson";

import { AppRouter } from "./router";

export const trpc = createTRPCReact<AppRouter>({});

export function createTrpcClient() {
  const router = useRouter();

  return trpc.createClient({
    links: [
      // 使用httpBatchLink来合并请求
      httpBatchLink ({
        url:  join(BASE_PATH, "/api/trpc"),
        async fetch(url, options) {
          const response = await fetch(url, options);

          if (response.status === 401) {
            router.push("/login"); // 重定向到登录页面
          }

          return response;
        },
      }),
    ],
    transformer: SuperJSON,
  });
}
