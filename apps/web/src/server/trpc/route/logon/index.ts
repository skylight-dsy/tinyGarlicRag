import { router } from "../../def";
import { authRouter } from "./userLogon";

export const logon = router({
  authRouter,
});
