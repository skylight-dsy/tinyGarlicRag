// hooks/useFilePreview.ts
import { message } from "antd";
import mammoth from "mammoth";
import { useState } from "react";
import { FileData } from "src/types/Files";
import { downloadFileUrl, PDFViewerUrl } from "src/utils/fetchUrls";

import { DocxPreviewState, PreviewState } from "../types";

export const useFilePreview = () => {
  const [txtPreview, setTxtPreview] = useState<PreviewState>({
    visible: false,
    content: "",
    fileName: "",
  });

  const [mdPreview, setMdPreview] = useState<PreviewState>({
    visible: false,
    content: "",
    fileName: "",
  });

  const [docxPreview, setDocxPreview] = useState<DocxPreviewState>({
    visible: false,
    content: "",
    fileName: "",
    html: "",
  });

  const handleDownload = async (docId: string, docName: string) => {
    try {
      const response = await fetch(`${downloadFileUrl}?doc_id=${docId}&doc_name=${docName}`);
      if (!response.ok) throw new Error(`无法下载文件: ${await response.text()}`);

      const blob = await response.blob();
      const downloadUrl = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = downloadUrl;
      a.download = docName;
      document.body.appendChild(a);
      a.click();
      URL.revokeObjectURL(downloadUrl);
      document.body.removeChild(a);
      message.success("文件下载成功");
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : "未知错误";
      message.error(`下载失败: ${errorMessage}`);
    }
  };

  const handlePreview = async (record: FileData) => {
    const { id, name } = record;

    if (/\.pdf$/i.test(name)) {
      try {
        const response = await fetch(
          `${downloadFileUrl}?doc_id=${id}&doc_name=${encodeURIComponent(name)}`,
        );
        if (!response.ok) throw new Error("文件获取失败");
        const blob = await response.blob();
        const pdfUrl = URL.createObjectURL(blob);
        const previewUrl = `${PDFViewerUrl}?url=${encodeURIComponent(pdfUrl)}&title=${encodeURIComponent(name)}`;
        window.open(previewUrl, "_blank");
        setTimeout(() => URL.revokeObjectURL(pdfUrl), 60 * 1000);
      } catch (e) {
        message.error("PDF 预览失败");
      }
    } else if (/\.txt$/i.test(name)) {
      try {
        const response = await fetch(
          `${downloadFileUrl}?doc_id=${id}&doc_name=${encodeURIComponent(name)}`,
        );
        if (!response.ok) throw new Error("文件获取失败");
        const text = await response.text();
        setTxtPreview({ visible: true, content: text, fileName: name });
      } catch (e) {
        message.error("TXT 预览失败");
      }
    } else if (/\.md$/i.test(name)) {
      try {
        const response = await fetch(
          `${downloadFileUrl}?doc_id=${id}&doc_name=${encodeURIComponent(name)}`,
        );
        if (!response.ok) throw new Error("文件获取失败");
        const text = await response.text();
        setMdPreview({ visible: true, content: text, fileName: name });
      } catch (e) {
        message.error("Markdown 预览失败");
      }
    } else if (/\.docx$/i.test(name)) {
      try {
        const response = await fetch(
          `${downloadFileUrl}?doc_id=${id}&doc_name=${encodeURIComponent(name)}`,
        );
        if (!response.ok) throw new Error("文件获取失败");
        const arrayBuffer = await response.arrayBuffer();
        const result = await mammoth.convertToHtml({ arrayBuffer });
        setDocxPreview({ visible: true, content: "", fileName: name, html: result.value });
      } catch (e) {
        message.error("Word 文档预览失败");
      }
    } else if (/\.doc$/i.test(name)) {
      message.info("旧版 .doc 格式不支持预览，请下载后查看");
      handleDownload(id, name);
    } else {
      message.info("暂不支持该文件类型的预览");
    }
  };

  const closeTxtPreview = () => setTxtPreview((prev) => ({ ...prev, visible: false }));
  const closeMdPreview = () => setMdPreview((prev) => ({ ...prev, visible: false }));
  const closeDocxPreview = () => setDocxPreview((prev) => ({ ...prev, visible: false }));

  return {
    txtPreview,
    mdPreview,
    docxPreview,
    handlePreview,
    handleDownload,
    closeTxtPreview,
    closeMdPreview,
    closeDocxPreview,
  };
};
