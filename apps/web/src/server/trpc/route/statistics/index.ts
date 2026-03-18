import { router } from "../../def";
import { getActiveUsersCount } from "./getActiveUsers";
import { getActiveUsersCountByDay } from "./getDailyActiveUsers";
import { getDailyModelTokenStats } from "./getDailyModelTokenStats";
import { getTopDislikeUsers } from "./getDislikeQuestion";
import { getNewKnowledgeBaseCount } from "./getnewKnowLedge";
import { getNewUsersCountByDay } from "./getNewUsers";
import { getOnlineUsersCount } from "./getOnlineUsersCount";
import { getAnsweredUnansweredCount } from "./getSystemUnanswered";
import { getDailyAnsweredUnansweredCount } from "./getSysyemDailyUnanswer";
import { getTopOperationsByCount } from "./getTop10Operate";
import { getTopUsersByQuestionsCount } from "./getTop10UserQuestion";
import { getDailyUserQuestionsCount } from "./getUserDailyQuestion";
import { getUserRetentionRate } from "./getUserRetentionRate";
import { getDailyUserRetentionRate } from "./getUserRetentionRateByDay";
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
  getUserRetentionRate,
  getTopOperationsByCount,
  getDailyUserRetentionRate,
  getAnsweredUnansweredCount,
  getDailyAnsweredUnansweredCount,
  getDailyModelTokenStats,
});
