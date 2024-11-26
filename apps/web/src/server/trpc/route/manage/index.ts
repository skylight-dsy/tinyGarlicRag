import { router } from "../../def";
import { updateUserPasswordRouter } from "./changeUserPassWord";
import { updateUserRoleRouter } from "./changeUserRole";
import { userRouter } from "./getAllusers";
import { getKnowledgeBaseMembers } from "./getAllusersByKnowledge";
import { getOperationLogs } from "./getOperationLogs";
import { userRouter as getTotalUsersSum } from "./getTotalUsersSum";

export const manage = router({
  userRouter,
  getTotalUsersSum,
  getOperationLogs,
  getKnowledgeBaseMembers,
  updateUserRoleRouter,
  updateUserPasswordRouter,
});
