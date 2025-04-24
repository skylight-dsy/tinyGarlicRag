import { message as antMessage } from "antd";
import { Message } from "src/models/message";

type HandleFeedbackType = (query: string, answer: string, feedback: number, knowledgeBaseId: number) => Promise<void>;
type UpdateMessageFeedbackType = (
  text: string,
  feedbackGiven: boolean,
  disliked?: number,
) => void;

export const handleLike = (
  message: Message,
  handleFeedback: HandleFeedbackType,
  index: number,
  messages: Message[],
  updateMessageFeedback: UpdateMessageFeedbackType,
  knowledgeBaseId: number, // 新增的参数
) => {
  if (!message.feedbackGiven) {
    if (message.sender === "assistant") {
      const userQuery = messages[index - 1];
      if (userQuery && userQuery.sender === "user") {
        handleFeedback(userQuery.text, message.text, 1, knowledgeBaseId); // 传入智能体 ID
        updateMessageFeedback(message.text, true, 0);
      }
    }
  } else if (message.disliked === 0) {
    handleFeedback(message.text, message.text, 3, knowledgeBaseId); // 传入智能体 ID
    updateMessageFeedback(message.text, false,undefined);
  }
};

export const handleDislike = async (
  message: Message,
  index: number,
  messages: Message[],
  updateMessageFeedback: UpdateMessageFeedbackType,
  putDislikeQuestion: any,
  deleteDislikeQuestion: any,
  knowledgeBaseId: number, // 新增的参数
) => {
  if (!message.feedbackGiven) {
    if (message.sender === "assistant") {
      const userQuery = messages[index - 1];
      if (userQuery && userQuery.sender === "user") {
        // updateMessageFeedback(message.text, true, false, true);
        let dislikeId = 0;

        try {
          if (knowledgeBaseId === 0) {
            antMessage.success("反馈成功");
            updateMessageFeedback(message.text, true, 99999);
            return;
          }
          const response = await putDislikeQuestion.mutateAsync({
            question: userQuery.text,
            unsatisfactoryAnswer: message.text,
            knowledgeBaseID: knowledgeBaseId, // 使用传入的智能体 ID
          });
          if (response.status === "success") {
            antMessage.success("反馈成功");
            dislikeId = response.dislikeId;
            updateMessageFeedback(message.text, true, dislikeId);
          } else {
            antMessage.error("提交反馈失败，请稍后再试");
          }
        } catch (error: any) {
          antMessage.error("提交反馈时出错，请稍后再试" + error.message);
        }
      }
    }
  } else if (message.disliked !== 0 && message.disliked) {
    try {
      if (knowledgeBaseId === 0) {
        antMessage.success("反馈成功");
        updateMessageFeedback(message.text, false,undefined);
        return;
      }
      const response = await deleteDislikeQuestion.mutateAsync({
        dislikeId: message.disliked,
      });
      if (response.status === "success") {
        antMessage.success("反馈成功");
        updateMessageFeedback(message.text, false,undefined);
      } else {
        antMessage.error("反馈出错，请稍后再试");
      }
    } catch (error: any) {
      antMessage.error("反馈出错，请稍后再试" + error.message);
    }
  }
};
