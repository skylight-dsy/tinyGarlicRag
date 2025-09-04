// hooks/handleGenerateReportClick.ts

import type { Message, Report } from "src/models/message";
import type { Conversation, KnowledgeBase } from "src/types/knowledgeBase";
import { getMessages } from "src/utils/chat/findChat";
import { getConversationById } from "src/utils/chat/findChat";

import numberToChinese from "../Components/MessageList/utils/numberToChinese";


function buildNumberedReportContent(sections: { title: string; content: string }[]): string {
  return sections
    .map((section, idx) => `${numberToChinese(idx + 1)}、${section.title}\n${section.content}`)
    .join("\n\n");
}

interface HandleGenerateReportClickParams {
  setFullReportVisible: (v: boolean) => void;
  setFullReportLoading: (v: boolean) => void;
  setFullReportContent: (v: string) => void;
  setCanGenerateReport: (v: boolean) => void;
  fullReportTaskIdRef: React.MutableRefObject<number>;
  selectedConversationId: string;
  knowledgeBases: KnowledgeBase[];
  directModelConversations: Conversation[];
  antMessage: any;
  messages: Map<string, Message[]>;
  handleGenerateFullReport: (params: {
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
      existingReportContent: string;
      knowledgeBaseIdList: string[];
    }) => Promise<{ title: string; content: string }[] | null>;
    setFullReportContent?: (content: string) => void;
    onAppend?: (content: string) => void;
  }) => Promise<string | null>;
  handleGenerateChapterContent: (params: {
    parentDialogId: string;
    promptContent: {
      paperTitle: string;
      chapterTitle: string;
      sections: { title: string; content: string }[];
    };
    existingReportContent: string;
    knowledgeBaseIdList: string[];
  }) => Promise<{ title: string; content: string }[] | null>;
  selectedKbIdMap: Record<number, Set<string>>;
  saveEssay: any;
  putQuestion: {
    mutateAsync: (params: {
      answer: string;
      question: string;
      knowledgeBaseName: string;
      conversationId: string;
      report?: Report;
      [key: string]: any;
    }) => Promise<any>;
  };
  updateMessagesCallback: (cb: (prevMessages: Message[]) => Message[]) => void;
}

export async function handleGenerateReportClick({
  setFullReportVisible,
  setFullReportLoading,
  setFullReportContent,
  setCanGenerateReport,
  fullReportTaskIdRef,
  selectedConversationId,
  knowledgeBases,
  directModelConversations,
  antMessage,
  messages,
  handleGenerateFullReport,
  handleGenerateChapterContent,
  selectedKbIdMap,
  saveEssay,
  putQuestion,
  updateMessagesCallback,
}: HandleGenerateReportClickParams) {
  setFullReportVisible(true);
  setFullReportLoading(true);
  setFullReportContent("");
  setCanGenerateReport(false);

  // 生成唯一任务id，防止并发冲突
  const taskId = Date.now();
  fullReportTaskIdRef.current = taskId;

  const parentDialogId = getConversationById(
    selectedConversationId,
    knowledgeBases,
    directModelConversations,
  )?.dialogID;
  if (!parentDialogId) {
    antMessage.error("未找到当前对话的 dialogID，无法生成报告文档");
    setFullReportLoading(false);
    return;
  }

  const currentMessages = getMessages(selectedConversationId, messages);
  const reportMsg = [...currentMessages]
    .reverse()
    .find((msg: Message) => msg.sender === "assistant" && msg.report?.outline?.length);
  const report = reportMsg?.report;

  if (!report) {
    antMessage.error("未找到大纲(report)，无法生成报告文档");
    setFullReportLoading(false);
    return;
  }
  const knowledgeBaseIdMap = Object.fromEntries(
    Object.entries(selectedKbIdMap).map(([chapterIdx, set]) => [chapterIdx, Array.from(set)]),
  );

  // 1. 先推送一条“基于大纲生成文档”消息
  let putRes;
  try {
    putRes = await putQuestion.mutateAsync({
      answer:  report.outline[0]?.sections[0]?.content || "",
      question: "基于大纲生成文档",
      knowledgeBaseName: "智慧报告",
      conversationId: selectedConversationId,
    });
    if (putRes?.id) {
      updateMessagesCallback((prev) => [
        ...prev,
        { sender: "user", text: "基于大纲生成文档", isEnd: true },
        {
          id: putRes.id,
          sender: "assistant",
          text: report.outline[0]?.sections[0]?.content || "",
          isEnd: true,
        },
      ]);
    }

  } catch (e) {
    antMessage.error("保存对话失败：" + (e as any)?.message || e);
    setFullReportLoading(false);
    return;
  }

  // 2. 继续生成报告
  let finalContent = "";
  await handleGenerateFullReport({
    report: report,
    paperTitle: report.outline[0]?.sections[0]?.content || "",
    parentDialogId,
    knowledgeBaseIdMap,
    handleGenerateChapterContent,
    setFullReportContent: (contentStr: string) => {
      setFullReportContent(contentStr);
      finalContent = contentStr;
    },
    onAppend: async (partialContent: string) => {
      if (fullReportTaskIdRef.current !== taskId) return;
      finalContent = partialContent;
      setFullReportContent(partialContent);
      try {
        await saveEssay.mutateAsync({
          messageId: currentMessages[currentMessages.length - 1].id ?? 0,
          essay: partialContent,
        });
      } catch (e) {
        antMessage.error("自动保存失败");
      }
    },
  });

  // 3. 生成完毕后再保存一次最终全文
  if (finalContent && parentDialogId) {
    try {
      await saveEssay.mutateAsync({
        messageId: currentMessages[currentMessages.length - 1].id ?? 0,
        essay: finalContent,
      });
      antMessage.success("文档已保存到服务器");
    } catch (e: any) {
      antMessage.error("文档保存失败: " + (e.message || e));
    }
  }
  setFullReportLoading(false);
}
