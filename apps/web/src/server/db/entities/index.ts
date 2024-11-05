import { knowledgeBaseEntitySchema } from "src/server/db/entities//knowledgeBase";
import { operationLogEntitySchema } from "src/server/db/entities//operationLog";
import { roleEntitySchema } from "src/server/db/entities//user";
import { conversationEntitySchema } from "src/server/db/entities//userConversations";
import { userQuestionEntitySchema } from "src/server/db/entities//userQuestion";
import { unsatisfactoryAnswerEntitySchema } from "src/server/db/entities/dislikeQuestion";
import { knowledgeBaseUserRelationEntitySchema } from "src/server/db/entities/knowledgeBaseUserRelation";
import { unansweredQuestionEntitySchema } from "src/server/db/entities/noAnswerQuestion";
import { agreementEntitySchema } from "src/server/db/entities/protocol";
import { satisfactoryQuestionEntitySchema } from "src/server/db/entities/satisfactoryQuestion";
import { tokenSpeedEntitySchema } from "src/server/db/entities/tokenSpeed";
import { userAgreementEntitySchema } from "src/server/db/entities/userAgreement";

import { userConversationTableEntitySchema } from "./userConversationTable";

export const entities = [
  roleEntitySchema,
  knowledgeBaseEntitySchema,
  userQuestionEntitySchema,
  unsatisfactoryAnswerEntitySchema,
  operationLogEntitySchema,
  conversationEntitySchema,
  agreementEntitySchema,
  userAgreementEntitySchema,
  knowledgeBaseUserRelationEntitySchema,
  satisfactoryQuestionEntitySchema,
  userConversationTableEntitySchema,
  tokenSpeedEntitySchema,
  unansweredQuestionEntitySchema,
];


