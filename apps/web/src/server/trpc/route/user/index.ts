import { router } from "../../def";
import { updateUserDepartment } from "./changeUserDepartment";
import { getUserKnowledgeBaseConfig } from "./getUserKnowledgeBaseConfig";
import { checkAdminExists } from "./hasAdmin";
import { logoutRouter } from "./logout";
import { removeKnowledgeBaseAdmin } from "./removeUserAsKnowledgeAdmin";
import { setKnowledgeBaseAdmin } from "./setUserAsKnowledgeAdmin";
import { list } from "./user";
import { verifyToken } from "./verify";

export const user = router({
  list,
  verifyToken,
  logoutRouter,
  checkAdminExists,
  setKnowledgeBaseAdmin,
  removeKnowledgeBaseAdmin,
  getUserKnowledgeBaseConfig,
  updateUserDepartment,
});
