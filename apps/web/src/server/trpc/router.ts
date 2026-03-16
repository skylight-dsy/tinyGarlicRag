import { trpc } from "./def";
import { agreement } from "./route/agreement";
import { audit } from "./route/audit";
import { chat } from "./route/chat";
import { docs } from "./route/docs";
import { knowledge } from "./route/knowledge";
import { login } from "./route/login";
import { logon } from "./route/logon";
import { manage } from "./route/manage";
import { statistics } from "./route/statistics";
import { user } from "./route/user";

export const appRouter = trpc.router({
  user,
  chat,
  login,
  logon,
  manage,
  knowledge,
  statistics,
  agreement,
  docs,
  audit,
});

export type AppRouter = typeof appRouter;

export type Caller = ReturnType<typeof appRouter.createCaller>;
