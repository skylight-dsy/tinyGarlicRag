import { router } from "../../def";
import { checkAdminExists } from "./hasAdmin";
import { logoutRouter } from "./logout";
import { list } from "./user";
import { verifyToken } from "./verify";

export const user = router({
  list,
  verifyToken,
  logoutRouter,
  checkAdminExists,
});
