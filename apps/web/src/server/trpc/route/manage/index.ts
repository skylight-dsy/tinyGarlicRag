import { router } from "../../def";
import { addUserToKnowledgeBase } from "./addUserToKnowledge";
import { adjustUserDepartment } from "./adjustUserDepartment";
import { adjustUserRole } from "./adjustUserRole";
import { appendUserDepartment } from "./appendUserDepartment";
import { changeDepartment } from "./changeDepartment";
import { changeUserInfo } from "./changeUserInfo";
import { updateUserPasswordRouter } from "./changeUserPassWord";
import { updateUserRoleRouter } from "./changeUserRole";
import { createDepartment } from "./createDepartment";
import { createModel } from "./createModel";
import { deleteDepartment } from "./deleteDepartment";
import { departmentTreeRouter } from "./departmentTreeRouter";
import { userRouter } from "./getAllusers";
import { getKnowledgeBaseMembers } from "./getAllusersByKnowledge";
import { getAllUsersInDepartment } from "./getAllUsersInDepartment";
import { getModelById } from "./getModelById";
import { getModels } from "./getModels";
import { getModelSupplies } from "./getModelSupplies";
import { getModelsUsageSummary } from "./getModelsUsageSummary";
import { getModelTags } from "./getModelTags";
import { getModelUsageHistory } from "./getModelUsageHistory";
import { getOperationLogs } from "./getOperationLogs";
import { userRouter as getTotalUsersSum } from "./getTotalUsersSum";
import { getUserDepartment } from "./getUserDepartment";
import { checkModelHealth, updateHealthCheckInterval } from "./healthCheck";
import { removeUserFromKnowledgeBase } from "./removeUserFromKnowledge";
import { updateKnowledgeBasePermission } from "./updateKnowledgeBasePermission";
import { updateModel } from "./updateModel";
import { updateModelStatus } from "./updateModelStatus";
import { validateModel } from "./validateModel";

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
  departmentTreeRouter,
  adjustUserDepartment,
  adjustUserRole,
  createDepartment,
  changeDepartment,
  changeUserInfo,
  appendUserDepartment,
  getUserDepartment,
  getAllUsersInDepartment,
  getModelTags,
  getModelSupplies,
  createModel,
  getModels,
  getModelsUsageSummary,
  getModelById,
  updateModel,
  updateModelStatus,
  validateModel,
  getModelUsageHistory,
  deleteDepartment,
  checkModelHealth,
  updateHealthCheckInterval,
});
