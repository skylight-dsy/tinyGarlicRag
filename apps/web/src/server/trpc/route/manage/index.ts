import { router } from "../../def";
import { addUserToKnowledgeBase } from "./addUserToKnowledge";
import { updateUserPasswordRouter } from "./changeUserPassWord";
import { updateUserRoleRouter } from "./changeUserRole";
import { userRouter } from "./getAllusers";
import { getKnowledgeBaseMembers } from "./getAllusersByKnowledge";
import { getOperationLogs } from "./getOperationLogs";
import { userRouter as getTotalUsersSum } from "./getTotalUsersSum";
import { removeUserFromKnowledgeBase } from "./removeUserFromKnowledge";
import { updateKnowledgeBasePermission } from "./updateKnowledgeBasePermission";

export const manage = router({
  userRouter,
  getTotalUsersSum,
  getOperationLogs,
  getKnowledgeBaseMembers,
  updateUserRoleRouter,
  updateUserPasswordRouter,
  addUserToKnowledgeBase,
  removeUserFromKnowledgeBase,
  updateKnowledgeBasePermission,
});
