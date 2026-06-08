import { router } from "../../def";
import { banKnowledge } from "./banKnowledge";
import { changeDocumentStatus } from "./changeFileStatus";
import { createOrUpdateLLM } from "./changeKnowledgeDialogSet";
import { checkReportAccess } from "./checkReportAccess";
import { createKnowledgeBase } from "./createKnowledge";
import { deleteDislikeQuestion } from "./deleteDislikeQuestion";
import { deleteKnowledgeBase } from "./deleteKnowledge";
import { downloadKnowledgeBaseDocument } from "./downloadFile";
import { getManageableKnowledgeBases } from "./getAdminKnowledge";
import { getParserIdByRemoteId } from "./getKbFileParserId";
import { getKnowledgeBases } from "./getKnowledge";
import { getKnowledgeBaseCoverImage } from "./getKnowledgeBaseCoverImage";
import { getKnowledgeBaseCoverImages } from "./getKnowledgeBaseCoverImages";
import { getKnowledgeBaseDocuments } from "./getKnowledgeBaseDocuments";
import { getLLMSettings } from "./getKnowledgeLmmset";
import { getKnowledgeBasePermission } from "./getKnowledgePression";
import { getReportKnowledgeBaseId } from "./getReportKnowledgeBaseId";
import { getUserConversation } from "./getUserConversation";
import { getKnowledgeBaseQuestions } from "./getUserQuestion";
import { getUserSatisfaction } from "./getUserSatisfactionRate";
import { togglePublishKnowledgeBase } from "./publishKnowledge";
import { putDislikeQuestion } from "./putDislikeQuestion";
import { saveUserConversation } from "./putQuestion";
import { getKnowledgeBasePublishStatus } from "./queryPublish";
import { deleteKnowledgeBaseDocument } from "./removeFile";
import { parseDocument } from "./reparseFile";
import { restoreKnowledge } from "./restoreKnowledge";
import { retrievalTest } from "./retrieval";
import { setPublishStatus } from "./setPublishStatus";
import { takedownKnowledge } from "./takedownKnowledge";
import { updateKnowledgeBase } from "./updateKnowledge";
import { updateUserConversation } from "./updateUserConversation";
import { uploadFileToKnowledgeBase } from "./uploadFile";

export const knowledge = router({
  saveUserConversation,
  putDislikeQuestion,
  createKnowledgeBase,
  deleteKnowledgeBase,
  getKnowledgeBases,
  getKnowledgeBaseQuestions,
  togglePublishKnowledgeBase,
  uploadFileToKnowledgeBase,
  updateKnowledgeBase,
  getKnowledgeBaseDocuments,
  deleteKnowledgeBaseDocument,
  downloadKnowledgeBaseDocument,
  getUserSatisfaction,
  changeDocumentStatus,
  parseDocument,
  createOrUpdateLLM,
  retrievalTest,
  getLLMSettings,
  getManageableKnowledgeBases,
  deleteDislikeQuestion,
  getUserConversation,
  updateUserConversation,
  getKnowledgeBasePermission,
  getKnowledgeBasePublishStatus,
  getParserIdByRemoteId,
  getKnowledgeBaseCoverImage,
  checkReportAccess,
  getKnowledgeBaseCoverImages,
  getReportKnowledgeBaseId,
  setPublishStatus,
  takedownKnowledge,
  restoreKnowledge,
  banKnowledge,
});
