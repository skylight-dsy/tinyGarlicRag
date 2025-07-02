export interface FileNameWithUrl {
  fileName: string;
  url?: string;
}

export interface Message {
  id?: number; // user_conversations 表的主键
  sender: "user" | "assistant" | "loading";
  text: string;
  error?: boolean;
  docs?: DocItem[];
  feedbackGiven?: boolean; // 记录是否已经提供反馈
  disliked?: number; // 记录是否喜欢
  think?: string // 记录思考的内容
  thinkTime?: number
  isEnd: boolean
  isEditing?: boolean
  fileNames?: FileNameWithUrl[];
}

export interface DocItem {
  content_ltks: string | null; // 文本内容
  img_id: string | null; // 图像ID
  image_base64: string | null; // 图像Base64数据
  docName: string
  kb_name: string | undefined
  chunk_name: string
}


export interface History {
  role: string;
  content: string;
}
