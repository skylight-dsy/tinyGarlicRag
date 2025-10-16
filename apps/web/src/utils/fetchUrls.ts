import { BASE_PATH } from "./processEnv";

export const downloadFileUrl = `${BASE_PATH}/api/downloadFile`;
export const downloadUrl = `${BASE_PATH}/api/download`;
export const uploadUrl = `${BASE_PATH}/api/upload`;
export const uploadImageLocalUrl = `${BASE_PATH}/api/uploadImageLocal`;
export const uploadAndParseGetContentUrl = `${BASE_PATH}/api/uploadAndParseGetContent`;
export const uploadFileToReportUrl = `${BASE_PATH}/api/uploadFileToReport`;
export const sendQueryUrl = `${BASE_PATH}/api/sendQuery`;
export const sendQueryToModelUrl = `${BASE_PATH}/api/sendQueryToModel`;
export const getConversationSummaryUrl =
 BASE_PATH == "/" ? "/api/getConversationSummary" : `${BASE_PATH}/api/getConversationSummary`;
export const getReportConversationSummaryUrl = `${BASE_PATH}/api/getReportConversationSummary`;


export const default_agent_jpg = BASE_PATH == "/" ? "/default_agent.jpg" : `${BASE_PATH}/default_agent.jpg`;
export const PDFViewerUrl = `${BASE_PATH}/pdfView`;

