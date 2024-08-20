import { auth } from "src/server/trpc/route/auth";

import { trpc } from "./def";
import { user } from "./route/user";

export const appRouter = trpc.router({
  auth,
  user,
});

export type AppRouter = typeof appRouter;

export type Caller = ReturnType<typeof appRouter.createCaller>;
