import { message as antMessage } from "antd";
import { Message } from "src/models/message";
import { deleteDislikeQuestion } from "src/server/trpc/route/knowledge/deleteDislikeQuestion";

type HandleFeedbackType = (query: string, answer: string, feedback: number, knowledgeBaseId: number) => Promise<void>;
type UpdateMessageFeedbackType = (
  text: string,
  feedbackGiven: boolean,
  liked?: boolean,
  disliked?: number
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
        updateMessageFeedback(message.text, true, true, 0);
      }
    }
  } else if (message.liked) {
    handleFeedback(message.text, message.text, 3, knowledgeBaseId); // 传入智能体 ID
    updateMessageFeedback(message.text, false, false, 0);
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
          const response = await putDislikeQuestion.mutateAsync({
            question: userQuery.text,
            unsatisfactoryAnswer: message.text,
            knowledgeBaseID: knowledgeBaseId, // 使用传入的智能体 ID
          });
          if (response.status === "success") {
            antMessage.success("反馈已提交");
            dislikeId = response.dislikeId;
          } else {
            antMessage.error("提交反馈失败，请稍后再试");
          }
        } catch (error: any) {
          antMessage.error("提交反馈时出错，请稍后再试" + error.message);
        }
        updateMessageFeedback(message.text, true, false, dislikeId);
      }
    }
  } else if (message.disliked) {
    try {
      const response = await deleteDislikeQuestion.mutateAsync({
        dislikeId: message.disliked,
      });
      if (response.status === "success") {
        antMessage.success("成功取消不喜欢");
      } else {
        antMessage.error("取消不喜欢出错，请稍后再试");
      }
    } catch (error: any) {
      antMessage.error("取消不喜欢出错，请稍后再试" + error.message);
    }
    const userQuery = messages[index - 1];
    if (userQuery && userQuery.sender === "user") {
      updateMessageFeedback(message.text, false, false, 0);
    }
  }
};
