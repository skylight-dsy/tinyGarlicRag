import { router } from "../../def";
import { createKnowledgeBase } from "./createKnowledge";
import { deleteKnowledgeBase } from "./deleteKnowledge";
import { getKnowledgeBases } from "./getKnowledge";
import { getKnowledgeBaseQuestions } from "./getUserQuestion";
import { togglePublishKnowledgeBase } from "./publishKnowledge";
import { putDislikeQuestion } from "./putDislikeQuestion";
import { saveUserConversation } from "./putQuestion";

export const knowledge = router({
  saveUserConversation,
  putDislikeQuestion,
  createKnowledgeBase,
  deleteKnowledgeBase,
  getKnowledgeBases,
  getKnowledgeBaseQuestions,
  togglePublishKnowledgeBase,
});
