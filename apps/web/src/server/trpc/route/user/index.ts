import { updateUserPassword } from "src/server/trpc/route/user/updateUserPassword";

import { router } from "../../def";
import { addUserFavoriteKnowledgeBase } from "./addUserFavoriteKnowledgeBase";
import { updateUserDepartment } from "./changeUserDepartment";
import { changeUserStatus } from "./changeUserStatus";
import { checkUserIdentityUnique } from "./checkUserIdentityUnique";
import { deleteUser } from "./deleteUser";
import { findUserByIdentityAndName } from "./findUserByIdentityAndName";
import { getCurrentUser } from "./getCurrentUser";
import { getDeactivatedModelNames } from "./getDeactivatedModelNames";
import { scheduleKnowledge } from "./getRecommendKnowledge";
import { getUserAndTopKnowledgeBases } from "./getUserAndTopKnowledgeBases";
import { getUserKnowledgeBaseConfig } from "./getUserKnowledgeBaseConfig";
import { getUserModels } from "./getUserModels";
import { checkAdminExists } from "./hasAdmin";
import { logoutRouter } from "./logout";
import { removeKnowledgeBaseAdmin } from "./removeUserAsKnowledgeAdmin";
import { removeUserFavoriteKnowledgeBase } from "./removeUserFavoriteKnowledgeBase";
import { setKnowledgeBaseAdmin } from "./setUserAsKnowledgeAdmin";
import { list } from "./user";
import { verifyToken } from "./verify";

export const user = router({
  list,
  deleteUser,
  verifyToken,
  logoutRouter,
  checkAdminExists,
  updateUserPassword,
  setKnowledgeBaseAdmin,
  removeKnowledgeBaseAdmin,
  getUserKnowledgeBaseConfig,
  updateUserDepartment,
  checkUserIdentityUnique,
  scheduleKnowledge,
  addUserFavoriteKnowledgeBase,
  removeUserFavoriteKnowledgeBase,
  getUserAndTopKnowledgeBases,
  findUserByIdentityAndName,
  getUserModels,
  getDeactivatedModelNames,
  changeUserStatus,
  getCurrentUser,
});
