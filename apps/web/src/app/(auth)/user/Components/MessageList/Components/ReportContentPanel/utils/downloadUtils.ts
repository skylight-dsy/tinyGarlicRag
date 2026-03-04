import { message } from "antd";
import { saveAs } from "file-saver";

import { generateDocxBuffer } from "./markdownToDocx";

export const sanitizeFilename = (filename: string): string => {
  return filename.replace(/[\\/:*?"<>|]/g, "_");
};

export const copyToClipboard = async (content: string): Promise<void> => {
  try {
    await navigator.clipboard.writeText(content);
    message.success("已复制到剪贴板");
  } catch {
    const textarea = document.createElement("textarea");
    textarea.value = content;
    textarea.style.position = "fixed";
    textarea.style.opacity = "0";
    document.body.appendChild(textarea);
    textarea.select();
    document.execCommand("copy");
    document.body.removeChild(textarea);
    message.success("已复制到剪贴板");
  }
};

export const downloadMarkdown = (content: string, title: string): void => {
  const contentWithTitle = `# ${title}\n\n${content}`;
  const filename = sanitizeFilename(title || "报告");
  const blob = new Blob([contentWithTitle], { type: "text/markdown;charset=utf-8" });
  saveAs(blob, `${filename}.md`);
  message.success("Markdown 文件下载成功");
};

export const downloadDocx = async (content: string, title: string): Promise<void> => {
  try {
    message.loading("正在生成 DOCX 文件...", 0);
    const contentWithTitle = `# ${title}\n\n${content}`;
    const buffer = await generateDocxBuffer(contentWithTitle);
    const blob = new Blob([buffer as unknown as ArrayBuffer], {
      type: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    });
    const filename = sanitizeFilename(title || "报告");
    saveAs(blob, `${filename}.docx`);
    message.destroy();
    message.success("DOCX 文件下载成功");
  } catch (error) {
    message.destroy();
    message.error("DOCX 生成失败，请稍后重试");
    console.error("DOCX generation error:", error);
  }
};
