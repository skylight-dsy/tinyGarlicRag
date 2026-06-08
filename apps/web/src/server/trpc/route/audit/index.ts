import { getAuditList } from "src/server/trpc/route/audit/getAuditList";

import { router } from "../../def";
import { adminDirectEdit } from "./adminDirectEdit";
import { approveAudit } from "./approveAudit";
import { cancelAudit } from "./cancelAudit";
import { getActiveAuditForKB } from "./getActiveAuditForKB";
import { getAuditCounts } from "./getAuditCounts";
import { getAuditDetail } from "./getAuditDetail";
import { getMyAuditList } from "./getMyAuditList";
import { getMyPendingAuditCounts } from "./getMyPendingAuditCounts";
import { rejectAudit } from "./rejectAudit";
import { resubmitAudit } from "./resubmitAudit";
import { saveAuditInlineEdit } from "./saveAuditInlineEdit";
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
  getAuditDetail,
  saveAuditInlineEdit,
  adminDirectEdit,
  getActiveAuditForKB,
});
