export interface Message {
  sender: "user" | "assistant" | "loading";
  text: string;
  error?: boolean;
  docs?: DocItem[];
  feedbackGiven?: boolean; // 记录是否已经提供反馈
  liked?: boolean; // 记录是否喜欢
  disliked?: number; // 记录是否不喜欢, 0代表“没有不喜欢”, 否则是dislike数据的id
  think?: string // 记录思考的内容
}

export interface DocItem {
  content_ltks: string | null; // 文本内容
  img_id: string | null; // 图像ID
  image_base64: string | null; // 图像Base64数据
  docName: string
  kb_name: string | undefined
  chunk_name: string
}
