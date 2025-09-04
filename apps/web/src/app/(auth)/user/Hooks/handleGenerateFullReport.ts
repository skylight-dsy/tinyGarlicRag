import { message as antMessage } from "antd";
import type { Report } from "src/models/message";

import numberToChinese from "../Components/MessageList/utils/numberToChinese";

/**
 * sections: { title: string, content: string }[]
 * chapterTitle: string
 */
function buildNumberedChapterContent(
  sections: { title: string; content: string }[],
  chapterTitle: string,
  chapterIdx: number,
) {
  // 一级标题（如：## 一、xxx）
  let str = `## ${numberToChinese(chapterIdx)}、${chapterTitle}\n\n`;
  // 二级编号如 ### 1.1 xxx
  str += sections
    .map(
      (section, idx) =>
        `### ${chapterIdx}.${idx + 1} ${section.title}\n${section.content}`,
    )
    .join("\n\n");
  return str;
}

/**
 * 生成完整报告文档（逐步叠加，每生成一章就展示一次，并支持分块保存）
 */
export async function handleGenerateFullReport({
  report,
  paperTitle,
  parentDialogId,
  knowledgeBaseIdMap,
  handleGenerateChapterContent,
  setFullReportContent,
  onAppend,
}: {
  report: Report;
  paperTitle?: string;
  parentDialogId: string;
  knowledgeBaseIdMap: Record<number, string[]>;
  handleGenerateChapterContent: (params: {
    parentDialogId: string;
    promptContent: {
      paperTitle: string;
      chapterTitle: string;
      sections: { title: string; content: string }[];
    };
    knowledgeBaseIdList: string[];
    existingReportContent: string;
  }) => Promise<{ title: string; content: string }[] | null>;
  setFullReportContent?: (content: string) => void;
  onAppend?: (content: string) => void;
}) {
  if (!report || !Array.isArray(report.outline) || !parentDialogId) {
    antMessage.error("缺少必要参数，无法生成报告文档");
    return null;
  }
  if (!handleGenerateChapterContent) {
    antMessage.error("未找到章节内容生成函数");
    return null;
  }

  const allChapterContents: string[] = [];
  let lastChapterContent = ""; // 记录上一章内容，第一章为空

  try {
    // 跳过 outline[0]（标题），从 1 开始
    for (let chapterIdx = 1; chapterIdx < report.outline.length; chapterIdx++) {
      const chapter = report.outline[chapterIdx];
      const knowledgeBaseIdList = knowledgeBaseIdMap?.[chapterIdx] || [];

      // 传递 existingReportContent
      const res = await handleGenerateChapterContent({
        parentDialogId,
        promptContent: {
          paperTitle: paperTitle || report.title || "",
          chapterTitle: chapter.title,
          sections: chapter.sections.map((sec) => ({
            title: sec.title,
            content: sec.content,
          })),
        },
        knowledgeBaseIdList,
        existingReportContent: lastChapterContent,
      });
      if (Array.isArray(res)) {
        // 拼接本章内容（带编号）
        const chapterContent = buildNumberedChapterContent(res, chapter.title, chapterIdx);
        allChapterContents.push(chapterContent);

        // 更新 lastChapterContent 为本章（用于下次传递）
        lastChapterContent = chapterContent;

        // 每生成一个章节内容就拼接并展示
        const partialText = allChapterContents.join("\n");
        setFullReportContent?.(partialText);
        onAppend?.(partialText);
      }
    }
    antMessage.success("报告文档生成完毕！");
    // 返回最终全文
    return allChapterContents.join("\n\n");
  } catch (e: any) {
    antMessage.error("生成报告文档失败: " + (e.message || e));
    return null;
  }
}
