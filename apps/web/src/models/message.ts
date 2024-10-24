export interface Message {
  sender: "user" | "assistant" | "loading";
  text: string;
  error?: boolean;
  docs?: string[] | string;
  feedbackGiven?: boolean; // 记录是否已经提供反馈
  liked?: boolean; // 记录是否喜欢
  disliked?: boolean; // 记录是否不喜欢
}
