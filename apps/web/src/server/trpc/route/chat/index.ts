import { router } from "../../def";
import { sendFeedback } from "./feedback";
import { chatRouter } from "./sendQuery";

export const chat = router({
  sendFeedback,
  chatRouter,
});
