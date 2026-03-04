export interface FileNameWithUrl {
  fileName: string;
  url?: string;
}

export interface TitleReferenceFile {
  id: string;
  sourceType: "local" | "knowledgeBase";
  name: string;
  size?: string;
  knowledgeBaseId?: number;
  remoteKnowledgeBaseId?: string;
  mode: "full" | "chapters";
  selectedChapters: string[];
}

// 递归类型定义
export interface SubSection {
  title: string;
  content: string;
  subSections?: SubSection[]; // 支持多级
}

export interface ReportSection {
  title: string;
  content: string;
  subSections?: SubSection[]; // 支持三级
}

export interface ReportOutlineItem {
  title: string;
  sections: ReportSection[];
}

export interface Report {
  title?: string;
  outline: ReportOutlineItem[];
  titleReferences?: TitleReferenceFile[];
}

export interface Message {
  id?: number;
  sender: "user" | "assistant" | "loading";
  text: string ;
  error?: boolean;
  docs?: DocItem[];
  feedbackGiven?: boolean;
  disliked?: number;
  think?: string;
  thinkTime?: number;
  isEnd: boolean;
  isEditing?: boolean;
  fileNames?: FileNameWithUrl[];
  report?: Report;
  streaming?: boolean;
}

export interface DocItem {
  content_ltks: string | null; // 文本内容
  img_id: string | null; // 图像ID
  image_base64: string | null; // 图像Base64数据
  docName: string;
  kb_name: string | undefined;
  chunk_name: string;
}

export interface History {
  role: string;
  content: string;
}
