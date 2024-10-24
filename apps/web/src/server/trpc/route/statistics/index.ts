import { router } from "../../def";
import { getActiveUsersCount } from "./getActiveUsers";
import { getActiveUsersCountByDay } from "./getDailyActiveUsers";
import { getTopDislikeUsers } from "./getDislikeQuestion";
import { getNewKnowledgeBaseCount } from "./getnewKnowLedge";
import { getNewUsersCountByDay } from "./getNewUsers";
import { getOnlineUsersCount } from "./getOnlineUsersCount";
import { getTopUsersByQuestionsCount } from "./getTop10UserQuestion";
import { getDailyUserQuestionsCount } from "./getUserDailyQuestion";
import { getNewConversationsCount } from "./getUsersConsations";
import { getDislikeAnswers } from "./queryDislikeQuestion";

export const statistics = router({
  getTopDislikeUsers,
  getDislikeAnswers,
  getOnlineUsersCount,
  getNewUsersCountByDay,
  getNewConversationsCount,
  getNewKnowledgeBaseCount,
  getActiveUsersCount,
  getActiveUsersCountByDay,
  getTopUsersByQuestionsCount,
  getDailyUserQuestionsCount,
});
