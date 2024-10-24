import { router } from "../../def";
import { updateAgreementStatus } from "./changeState";
import { getUserAgreementsStatus } from "./checkAgreement";
import { getActiveAgreements } from "./getAgreement";
import { putAgreement } from "./putAgreement";
import { getAgreements } from "./queryAgreement";
import { getUserAgreements } from "./queryUserAgreement";
import { setUserAgreement } from "./signAgreement";


export const agreement = router({
  putAgreement,
  getAgreements,
  updateAgreementStatus,
  getUserAgreements,
  getActiveAgreements,
  getUserAgreementsStatus,
  setUserAgreement,
});
