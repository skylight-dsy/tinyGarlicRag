import { knowledgeBaseEntitySchema } from "src/server/db/entities//knowledgeBase";
import { operationLogEntitySchema } from "src/server/db/entities//operationLog";
import { roleEntitySchema } from "src/server/db/entities//user";
import { conversationEntitySchema } from "src/server/db/entities//userConversations";
import { conversationListEntitySchema } from "src/server/db/entities/conversationList";
import { departmentEntitySchema } from "src/server/db/entities/department";
import { departmentUserRelationEntitySchema } from "src/server/db/entities/departmentUserRelation";
import { unsatisfactoryAnswerEntitySchema } from "src/server/db/entities/dislikeQuestion";
import { knowledgeBaseAuditEntitySchema } from "src/server/db/entities/KnowledgeBaseAudit";
import { knowledgeBaseLLMEntitySchema } from "src/server/db/entities/knowledgeBaseLLM";
import { knowledgeBaseUserRelationEntitySchema } from "src/server/db/entities/knowledgeBaseUserRelation";
import { modelEntitySchema } from "src/server/db/entities/model";
import { modelHaveTagsEntitySchema } from "src/server/db/entities/modelHaveTags";
import { modelSupplyEntitySchema } from "src/server/db/entities/modelSupply";
import { modelTagEntitySchema } from "src/server/db/entities/modelTag";
import { modelUsageLogEntitySchema } from "src/server/db/entities/modelUsageLog";
import { unansweredQuestionEntitySchema } from "src/server/db/entities/noAnswerQuestion";
import { agreementEntitySchema } from "src/server/db/entities/protocol";
import { reportSectionFileReferenceEntitySchema } from "src/server/db/entities/reportSectionFileReference";
import { satisfactoryQuestionEntitySchema } from "src/server/db/entities/satisfactoryQuestion";
import { tokenSpeedEntitySchema } from "src/server/db/entities/tokenSpeed";
import { userAgreementEntitySchema } from "src/server/db/entities/userAgreement";
import { userConversationEssayEntitySchema } from "src/server/db/entities/userConversationEssays";
import { userFavoriteKnowledgeBaseEntitySchema } from "src/server/db/entities/userFavoriteKnowledgeBase";

export const entities = [
  roleEntitySchema,
  knowledgeBaseEntitySchema,
  unsatisfactoryAnswerEntitySchema,
  operationLogEntitySchema,
  conversationEntitySchema,
  agreementEntitySchema,
  userAgreementEntitySchema,
  knowledgeBaseUserRelationEntitySchema,
  satisfactoryQuestionEntitySchema,
  tokenSpeedEntitySchema,
  unansweredQuestionEntitySchema,
  conversationListEntitySchema,
  knowledgeBaseLLMEntitySchema,
  userFavoriteKnowledgeBaseEntitySchema,
  userConversationEssayEntitySchema,
  departmentEntitySchema,
  departmentUserRelationEntitySchema,
  reportSectionFileReferenceEntitySchema,
  modelEntitySchema,
  modelSupplyEntitySchema,
  modelTagEntitySchema,
  modelHaveTagsEntitySchema,
  modelUsageLogEntitySchema,
  knowledgeBaseAuditEntitySchema,
];


