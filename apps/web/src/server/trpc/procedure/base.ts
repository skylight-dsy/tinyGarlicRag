import { trpc } from "src/server/trpc/def";
import { authMiddleware } from "src/server/trpc/middleware/verifyToken";
import { withLoggerContext } from "src/server/trpc/middleware/with-logger-context";

export const baseProcedure = trpc.procedure;

export const authProcedure = baseProcedure.use(withLoggerContext).use(authMiddleware);
