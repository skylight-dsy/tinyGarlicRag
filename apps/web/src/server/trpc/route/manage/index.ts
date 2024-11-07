import { router } from "../../def";
import { userRouter } from "./getAllusers";
import { getKnowledgeBaseMembers } from "./getAllusersByKnowledge";
import { getOperationLogs } from "./getOperationLogs";
import { userRouter as getTotalUsersSum } from "./getTotalUsersSum";

export const manage = router({
  userRouter,
  getTotalUsersSum,
  getOperationLogs,
  getKnowledgeBaseMembers,
});
