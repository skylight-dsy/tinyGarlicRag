import { message } from "antd";
import { saveAs } from "file-saver";

import { generateDocxBufferFromHtml } from "./htmlToDocx";
import { generateDocxBuffer } from "./markdownToDocx";

export const sanitizeFilename = (filename: string): string => {
  return filename.replace(/[\\/:*?"<>|]/g, "_");
};

/** 复制纯文本（原始 markdown） */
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

/**
 * Fix 6: 复制富文本 HTML 到剪贴板
 * 同时写入 text/html 和 text/plain 两种格式
 */
export const copyHtmlToClipboard = async (html: string): Promise<void> => {
  try {
    // 从 HTML 中提取纯文本
    const tempDiv = document.createElement("div");
    tempDiv.innerHTML = html;
    const plainText = tempDiv.textContent || tempDiv.innerText || "";

    const htmlBlob = new Blob([html], { type: "text/html" });
    const textBlob = new Blob([plainText], { type: "text/plain" });

    const clipboardItem = new ClipboardItem({
      "text/html": htmlBlob,
      "text/plain": textBlob,
    });
    await navigator.clipboard.write([clipboardItem]);
    message.success("已复制到剪贴板（富文本）");
  } catch {
    // 降级到纯文本复制
    const tempDiv = document.createElement("div");
    tempDiv.innerHTML = html;
    const plainText = tempDiv.textContent || tempDiv.innerText || "";
    await copyToClipboard(plainText);
  }
};

/** 下载 markdown 文件（原始 markdown） */
export const downloadMarkdown = (content: string, title: string): void => {
  const contentWithTitle = `# ${title}\n\n${content}`;
  const filename = sanitizeFilename(title || "报告");
  const blob = new Blob([contentWithTitle], { type: "text/markdown;charset=utf-8" });
  saveAs(blob, `${filename}.md`);
  message.success("Markdown 文件下载成功");
};

/** Fix 6: 将编辑后的 HTML 转换为简易 markdown 并下载 */
export const downloadHtmlAsMarkdown = (html: string, title: string): void => {
  const plainText = htmlToSimpleMarkdown(html);
  const contentWithTitle = `# ${title}\n\n${plainText}`;
  const filename = sanitizeFilename(title || "报告");
  const blob = new Blob([contentWithTitle], { type: "text/markdown;charset=utf-8" });
  saveAs(blob, `${filename}.md`);
  message.success("Markdown 文件下载成功");
};

/** 下载 DOCX（原始 markdown） */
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

/** Fix 6: 从编辑后的 HTML 生成 DOCX 并下载
 *  Bug 1 fix: 直接 HTML → DOCX，保留 Quill 工具栏设置的字号、加粗、斜体等行内样式，
 *  不再绕 markdown（markdown 没有字号语义，会丢失）。 */
export const downloadHtmlAsDocx = async (html: string, title: string): Promise<void> => {
  try {
    message.loading("正在生成 DOCX 文件...", 0);
    const buffer = await generateDocxBufferFromHtml(html, title);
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

/* ————— 内部工具函数 ————— */

/**
 * 简易 HTML → Markdown 转换
 * 处理 Quill 产出的常见标签：h1-h4, p, strong, em, u, ul/ol/li
 */
function htmlToSimpleMarkdown(html: string): string {
  const div = document.createElement("div");
  div.innerHTML = html;

  const lines: string[] = [];

  function processNode(node: Node): string {
    if (node.nodeType === Node.TEXT_NODE) {
      return node.textContent || "";
    }

    if (node.nodeType !== Node.ELEMENT_NODE) {
      return "";
    }

    const el = node as HTMLElement;
    const tag = el.tagName.toLowerCase();

    // 获取子内容
    const childContent = Array.from(el.childNodes)
      .map((child) => processNode(child))
      .join("");

    switch (tag) {
      case "h1":
        return `# ${childContent}\n\n`;
      case "h2":
        return `## ${childContent}\n\n`;
      case "h3":
        return `### ${childContent}\n\n`;
      case "h4":
        return `#### ${childContent}\n\n`;
      case "p":
        return `${childContent}\n\n`;
      case "br":
        return "\n";
      case "strong":
      case "b":
        return `**${childContent}**`;
      case "em":
      case "i":
        return `*${childContent}*`;
      case "u":
        return childContent; // markdown 没有下划线
      case "ul":
      case "ol":
        return childContent;
      case "li": {
        const parent = el.parentElement;
        if (parent && parent.tagName.toLowerCase() === "ol") {
          const idx = Array.from(parent.children).indexOf(el) + 1;
          return `${idx}. ${childContent}\n`;
        }
        return `- ${childContent}\n`;
      }
      case "span":
        return childContent;
      default:
        return childContent;
    }
  }

  Array.from(div.childNodes).forEach((node) => {
    const result = processNode(node);
    if (result) {
      lines.push(result);
    }
  });

  return lines.join("").replace(/\n{3,}/g, "\n\n").trim();
}
