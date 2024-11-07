import { router } from "../../def";
import { sendFeedback } from "./feedback";
import { getUserAccessibleKnowledgeBases } from "./getAvailableKnowLedge";
import { getKnowledgeBaseStatistics } from "./getClassificationQuestion";
import { getUnansweredQuestions } from "./getNoAnswerDetail";
import { getUnansweredQuestionsInRange } from "./getNoAnswerQuestion";
import { getTokenSpeedInRange } from "./getSpeed";
import { getUserSatisfactionFeedback } from "./getUserFeedBack";
import { getMentionedQuestionsStatistics } from "./getUserQuestion";
import { createUnansweredQuestion } from "./putNoAnswerQuestion";
import { createTokenSpeedEntry } from "./putSpeed";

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
});
