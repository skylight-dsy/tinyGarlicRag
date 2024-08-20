import { auth } from "src/server/trpc/route/auth";

import { trpc } from "./def";
import { bill } from "./route/bill";
import { config } from "./route/config";

export const appRouter = trpc.router({
  auth,
  config,
  bill,
});

export type AppRouter = typeof appRouter;

export type Caller = ReturnType<typeof appRouter.createCaller>;
