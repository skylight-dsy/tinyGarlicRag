import { router } from "../../def";
import { sendFeedback } from "./feedback";
import { getTokenSpeedInRange } from "./getSpeed";
import { createTokenSpeedEntry } from "./putSpeed";

export const chat = router({
  sendFeedback,
  createTokenSpeedEntry,
  getTokenSpeedInRange,
});
