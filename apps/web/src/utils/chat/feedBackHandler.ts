import { message as antMessage } from "antd";
import { Message } from "src/models/message";

type HandleFeedbackType = (query: string, answer: string, feedback: number, knowledgeBaseId: number) => Promise<void>;
type UpdateMessageFeedbackType = (
  text: string,
  feedbackGiven: boolean,
  liked?: boolean,
  disliked?: boolean
) => void;

export const handleLike = (
  message: Message,
  handleFeedback: HandleFeedbackType,
  updateMessageFeedback: UpdateMessageFeedbackType,
  knowledgeBaseId: number, // 新增的参数
) => {
  if (!message.feedbackGiven) {
    if (message.sender === "assistant") {
      handleFeedback(message.text, message.text, 1, knowledgeBaseId); // 传入知识库 ID
      updateMessageFeedback(message.text, true, true, false);
    }
  } else if (message.liked) {
    handleFeedback(message.text, message.text, 3, knowledgeBaseId); // 传入知识库 ID
    updateMessageFeedback(message.text, false, false, false);
  }
};

export const handleDislike = async (
  message: Message,
  index: number,
  messages: Message[],
  handleFeedback: HandleFeedbackType,
  updateMessageFeedback: UpdateMessageFeedbackType,
  putDislikeQuestion: any,
  knowledgeBaseId: number, // 新增的参数
) => {

  if (!message.feedbackGiven) {
    if (message.sender === "assistant") {
      const userQuery = messages[index - 1];
      if (userQuery && userQuery.sender === "user") {
        handleFeedback(userQuery.text, message.text, 2, knowledgeBaseId); // 传入知识库 ID
        updateMessageFeedback(message.text, true, false, true);

        try {
          const response = await putDislikeQuestion.mutateAsync({
            question: userQuery.text,
            unsatisfactoryAnswer: message.text,
            knowledgeBaseID: knowledgeBaseId, // 使用传入的知识库 ID
          });
          if (response.status === "success") {
            antMessage.success("反馈已提交");
          } else {
            antMessage.error("提交反馈失败，请稍后再试");
          }
        } catch (error) {
          console.error("提交反馈时出错:", error);
          antMessage.error("提交反馈时出错，请稍后再试");
        }
      }
    }
  } else if (message.disliked) {
    const userQuery = messages[index - 1];
    if (userQuery && userQuery.sender === "user") {
      handleFeedback(userQuery.text, message.text, 3, knowledgeBaseId); // 传入知识库 ID
      updateMessageFeedback(message.text, false, false, false);
    }
  }
};
