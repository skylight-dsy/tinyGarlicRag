import { httpBatchLink } from "@trpc/client";
import { createTRPCReact } from "@trpc/react-query";
import { useRouter } from "next/navigation";
import SuperJSON from "superjson";

import { AppRouter } from "./router";

export const trpc = createTRPCReact<AppRouter>({});

export function createTrpcClient() {
  const router = useRouter();

  return trpc.createClient({
    links: [
      httpBatchLink({
        url: "/api/trpc",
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
