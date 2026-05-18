// 数据集（智能体）支持解析的文件扩展名白名单。
// 与 RAGFlow 后端实际支持的解析器保持一致，避免上传/重解析无法识别的文件类型。
export const SUPPORTED_KNOWLEDGE_FILE_EXTENSIONS = [
  // 文档（旧版 .doc 解析器不可用，仅支持 .docx）
  "pdf", "docx", "txt", "md", "html", "htm",
  // 表格
  "xls", "xlsx", "csv",
  // 演示文稿
  "ppt", "pptx",
  // 图片（走 OCR）
  "jpg", "jpeg", "png", "gif", "bmp", "tif", "tiff",
  // 邮件
  "eml",
  // 压缩包
  "rar", "zip", "7z",
] as const;

export const SUPPORTED_KNOWLEDGE_FILE_ACCEPT
  = SUPPORTED_KNOWLEDGE_FILE_EXTENSIONS.map((ext) => `.${ext}`).join(",");

const SUPPORTED_EXT_SET = new Set<string>(SUPPORTED_KNOWLEDGE_FILE_EXTENSIONS);

export function getFileExtension(fileName: string): string {
  const idx = fileName.lastIndexOf(".");
  if (idx < 0 || idx === fileName.length - 1) return "";
  return fileName.slice(idx + 1).toLowerCase();
}

export function isSupportedKnowledgeFile(fileName: string): boolean {
  const ext = getFileExtension(fileName);
  return ext !== "" && SUPPORTED_EXT_SET.has(ext);
}
