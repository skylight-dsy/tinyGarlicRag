import { router } from "../../def";
import { updateUserDepartment } from "./changeUserDepartment";
import { checkUserIdentityUnique } from "./checkUserIdentityUnique";
import { deleteUser } from "./deleteUser";
import { scheduleKnowledge } from "./getRecommandKnowledge";
import { getUserKnowledgeBaseConfig } from "./getUserKnowledgeBaseConfig";
import { checkAdminExists } from "./hasAdmin";
import { logoutRouter } from "./logout";
import { removeKnowledgeBaseAdmin } from "./removeUserAsKnowledgeAdmin";
import { setKnowledgeBaseAdmin } from "./setUserAsKnowledgeAdmin";
import { list } from "./user";
import { verifyToken } from "./verify";

export const user = router({
  list,
  deleteUser,
  verifyToken,
  logoutRouter,
  checkAdminExists,
  setKnowledgeBaseAdmin,
  removeKnowledgeBaseAdmin,
  getUserKnowledgeBaseConfig,
  updateUserDepartment,
  checkUserIdentityUnique,
  scheduleKnowledge,
});
