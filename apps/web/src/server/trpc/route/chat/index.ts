import { router } from "../../def";
import { changeDialogSet } from "./changeDialogSet";
import { changeConversationModel } from "./changeModelName";
import { clearAllAgentConversations } from "./clearAllconversationsWithKnowledge";
import { clearAllDirectModelConversations } from "./clearAllConversationsWithModal";
import { createConversation } from "./createNewConversation";
import { createConversationWithModel } from "./createNewConversationWithModel";
import { deleteUserConversationsInKnowledgeBase } from "./deleteChatInKnowledge";
import { deleteConversation } from "./deleteConversation";
import { sendFeedback } from "./feedback";
import { getUserAccessibleKnowledgeBases } from "./getAvailableKnowLedge";
import { getLastReference } from "./getChatRefrence";
import { getKnowledgeBaseStatistics } from "./getClassificationQuestion";
import { getUserConversationsInKnowledgeBase } from "./getConversation";
import { getConversationHistory } from "./getHistoryConversation";
import { getUnansweredQuestions } from "./getNoAnswerDetail";
import { getUnansweredQuestionsInRange } from "./getNoAnswerQuestion";
import { getTokenSpeedInRange } from "./getSpeed";
import { getUserDirectModelConversations } from "./getUserConversationWithModel";
import { getUserSatisfactionFeedback } from "./getUserFeedBack";
import { getMentionedQuestionsStatistics } from "./getUserQuestion";
import { createUnansweredQuestion } from "./putNoAnswerQuestion";
import { createTokenSpeedEntry } from "./putSpeed";
import { renameConversation } from "./renameConversation";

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
});
