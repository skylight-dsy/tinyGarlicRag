import { getAuditList } from "src/server/trpc/route/audit/getAuditList";

import { router } from "../../def";
import { approveAudit } from "./approveAudit";
import { cancelAudit } from "./cancelAudit";
import { getAuditCounts } from "./getAuditCounts";
import { getMyAuditList } from "./getMyAuditList";
import { getMyPendingAuditCounts } from "./getMyPendingAuditCounts";
import { rejectAudit } from "./rejectAudit";
import { resubmitAudit } from "./resubmitAudit";
import { submitAudit } from "./submitAudit";

export const audit = router({
  getAuditList,
  approveAudit,
  rejectAudit,
  submitAudit,
  getAuditCounts,
  getMyAuditList,
  cancelAudit,
  getMyPendingAuditCounts,
  resubmitAudit,
});
