// fetchUrls.ts
import { BASE_PATH } from "./processEnv";

/**
 * URL 构建器类，用于生成所有的 API 和资源 URL
 */
class UrlBuilder {
  private basePath: string;

  constructor(basePath: string | number | undefined | null) {
    this.basePath = this.normalizeBasePath(basePath);
  }

  private normalizeBasePath(path: any): string {
    // 转换为字符串
    const strPath = String(path || "");

    // 处理特殊值
    if (!strPath || strPath === "0" || strPath === "/") {
      return "";
    }

    // 规范化路径
    let normalized = strPath;

    // 移除末尾斜杠
    if (normalized.endsWith("/")) {
      normalized = normalized.slice(0, -1);
    }

    // 确保以斜杠开头
    if (normalized && !normalized.startsWith("/")) {
      normalized = "/" + normalized;
    }

    return normalized;
  }

  build(endpoint: string): string {
    // 确保 endpoint 以斜杠开头
    const cleanEndpoint = endpoint.startsWith("/") ? endpoint : `/${endpoint}`;
    return this.basePath + cleanEndpoint;
  }
}

// 创建 URL 构建器实例
const urlBuilder = new UrlBuilder(BASE_PATH);

// 导出所有 URL
export const downloadFileUrl = urlBuilder.build("/api/downloadFile");
export const downloadUrl = urlBuilder.build("/api/download");
export const uploadUrl = urlBuilder.build("/api/upload");
export const uploadImageLocalUrl = urlBuilder.build("/api/uploadImageLocal");
export const uploadAndParseGetContentUrl = urlBuilder.build("/api/uploadAndParseGetContent");
export const uploadFileToReportUrl = urlBuilder.build("/api/uploadFileToReport");
export const sendQueryUrl = urlBuilder.build("/api/sendQuery");
export const sendQueryToModelUrl = urlBuilder.build("/api/sendQueryToModel");
export const getConversationSummaryUrl = urlBuilder.build("/api/getConversationSummary");
export const getReportConversationSummaryUrl = urlBuilder.build("/api/getReportConversationSummary");
export const getLastReferencesUrl = urlBuilder.build("/api/getLastReference");
export const fetchImageUrl = urlBuilder.build("/api/fetchRemoteImage");

// 静态资源
export const default_agent_jpg = urlBuilder.build("/default_agent.jpg");
export const PDFViewerUrl = urlBuilder.build("/pdfView");
export const default_knowledge_cover_png = urlBuilder.build("/knowledgeCover.png");
export const default_file_background_png = urlBuilder.build("/fileBackground.png");

// 导出构建器以便其他地方使用
export { urlBuilder };
