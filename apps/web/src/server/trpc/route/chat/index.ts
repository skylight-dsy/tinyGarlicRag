import {
  deleteAllReferences,
  deleteReferences,
  getAllReferences,
  getSectionReferences,
  getTitleReferences,
  saveSectionReferences,
  saveTitleReferences,
} from "src/server/trpc/route/chat/titleReferences";

import { router } from "../../def";
import { addFavoriteConversation } from "./addFavoriteConversation";
import { changeDialogSet } from "./changeDialogSet";
import { changeConversationModel } from "./changeModelName";
import { clearAllAgentConversations } from "./clearAllconversationsWithKnowledge";
import { clearAllDirectModelConversations } from "./clearAllConversationsWithModal";
import { createConversation } from "./createNewConversation";
import { createConversationWithModel } from "./createNewConversationWithModel";
import { createReport } from "./createReport";
import { createReportConversation } from "./createReportConversation";
import { deleteUserConversationsInKnowledgeBase } from "./deleteChatInKnowledge";
import { deleteConversation } from "./deleteConversation";
import { editReportText } from "./editReportText";
import { sendFeedback } from "./feedback";
import { generateChapterContent } from "./generateChapterContent";
import { generateFullReport } from "./generateFullReport";
import { getAllQuestionsMerged } from "./getAllQuestions";
import { getUserAccessibleKnowledgeBases } from "./getAvailableKnowLedge";
import { getLastReference } from "./getChatRefrence";
import { getKnowledgeBaseStatistics } from "./getClassificationQuestion";
import { getUserConversationsInKnowledgeBase } from "./getConversation";
import { getEssay } from "./getEssay";
import { getFeedbackCount } from "./getFeedbackCount";
import { getConversationHistory } from "./getHistoryConversation";
import { getUnansweredQuestions } from "./getNoAnswerDetail";
import { getUnansweredQuestionsInRange } from "./getNoAnswerQuestion";
import { getQuestionCountInKnowledge } from "./getQuestionCountInKnowledge";
import { getReportSectionReferences } from "./getReportSectionReferences";
import { getTokenSpeedInRange } from "./getSpeed";
import { getUserDirectModelConversations } from "./getUserConversationWithModel";
import { getUserSatisfactionFeedback } from "./getUserFeedBack";
import { getMentionedQuestionsStatistics } from "./getUserQuestion";
import { createUnansweredQuestion } from "./putNoAnswerQuestion";
import { createTokenSpeedEntry } from "./putSpeed";
import { removeFavoriteConversation } from "./removeFavoriteConversation";
import { renameConversation } from "./renameConversation";
import { saveEssay } from "./saveEssay";
import { saveReport } from "./saveReport";
import { updateReportOutlineItem } from "./updateReportOutlineItem";

export const chat = router({
  sendFeedback,
  createTokenSpeedEntry,
  getTokenSpeedInRange,
  createUnansweredQuestion,
  getUnansweredQuestionsInRange,
  getKnowledgeBaseStatistics,
  getUnansweredQuestions,
  getUserSatisfactionFeedback,
  getMentionedQuestionsStatistics,
  getUserAccessibleKnowledgeBases,
  createConversation,
  getUserConversationsInKnowledgeBase,
  getConversationHistory,
  deleteConversation,
  renameConversation,
  getLastReference,
  changeDialogSet,
  createConversationWithModel,
  getUserDirectModelConversations,
  clearAllDirectModelConversations,
  clearAllAgentConversations,
  deleteUserConversationsInKnowledgeBase,
  changeConversationModel,
  createReport,
  createReportConversation,
  generateChapterContent,
  updateReportOutlineItem,
  saveEssay,
  saveReport,
  getEssay,
  generateFullReport,
  getQuestionCountInKnowledge,
  getFeedbackCount,
  getAllQuestionsMerged,
  getReportSectionReferences,
  addFavoriteConversation,
  removeFavoriteConversation,
  deleteAllReferences,
  deleteReferences,
  getAllReferences,
  getSectionReferences,
  getTitleReferences,
  saveSectionReferences,
  saveTitleReferences,
  editReportText,
});
