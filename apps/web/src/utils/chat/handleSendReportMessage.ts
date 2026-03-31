import { handleAutoRenameReportConversation } from "src/app/(auth)/user/Hooks/handleAutoRenameReportConversation";
import type { Message } from "src/models/message";
import type { Report } from "src/models/message";
import { KnowledgeBase } from "src/types/knowledgeBase";

export async function handleSendReportMessage({
  text,
  setIsLoading,
  setIsProcessing,
  setInputValue,
  setIsFaqVisible,
  setIsPaused,
  updateMessagesCallback,
  handleCreateReport,
  putQuestion,
  conversationId,
  model,
  scrollToBottom,
  currentMessages,
  renameConversation,
  setKnowledgeBases,
}: {
  text: string;
  setIsLoading: (v: boolean) => void;
  setIsProcessing: (v: boolean) => void;
  setInputValue: (v: string) => void;
  setIsFaqVisible: (v: boolean) => void;
  setIsPaused: (v: boolean) => void;
  updateMessagesCallback: (cb: (prev: Message[]) => Message[]) => void;
  handleCreateReport: (params: { query: string; llmId: string; conversationId: string }) => Promise<{
    outline: {
      title: string;
      sections: {
        title: string;
        content: string;
      }[];
    }[];
  } | undefined>;
  putQuestion: {
    mutateAsync: (params: {
      answer: string;
      question: string;
      knowledgeBaseName: string;
      conversationId: string;
      report?: Report;
      modelName?: string; // 新增：用于Token统计
      [key: string]: any;
    }) => Promise<any>;
  };
  conversationId: string;
  model: string;
  scrollToBottom: () => void;
  currentMessages: Message[];
  renameConversation: any
  setKnowledgeBases: React.Dispatch<React.SetStateAction<KnowledgeBase[]>>,
}) {
  // 1. 添加 user 消息和 assistant loading 消息
  updateMessagesCallback((prevMessages) => [
    ...prevMessages,
    { sender: "user", text, isEnd: true },
    { sender: "assistant", text: "正在分析报告中...", isEnd: false },
  ]);
  setIsLoading(true);
  setIsProcessing(true);
  setInputValue("");
  setIsFaqVisible(false);
  scrollToBottom();

  // 2. 请求后端
  let reportRes: {
    outline: {
      title: string;
      sections: {
        title: string;
        content: string;
      }[];
    }[];
  } | undefined;
  try {
    reportRes = await handleCreateReport({
      query: text,
      llmId: model,
      conversationId: conversationId,
    });
  } catch {
    updateMessagesCallback((prevMessages) => {
      // 移除最后一个 assistant loading
      const msgs = [...prevMessages];
      for (let i = msgs.length - 1; i >= 0; i--) {
        if (msgs[i].sender === "assistant" && msgs[i].isEnd === false && msgs[i].text === "正在分析报告中...") {
          msgs.splice(i, 1);
          break;
        }
      }
      return [
        ...msgs,
        { sender: "assistant", text: "报告生成失败，请稍后重试", isEnd: true },
      ];
    });
    setIsLoading(false);
    setIsProcessing(false);
    setIsPaused(false);
    return;
  }



  if (currentMessages.length < 2) {
    handleAutoRenameReportConversation(
      conversationId,
      text,
      renameConversation,
      setKnowledgeBases,
    );

  }

  // 5. 保存问答到数据库（answer可为空，report存结构体）
  try {
    const putRes = await putQuestion.mutateAsync({
      answer: "",
      question: text,
      knowledgeBaseName: "智慧报告",
      conversationId,
      report: reportRes,
      modelName: model, // 传递模型名用于Token统计
    });
    let id: number | undefined = undefined;
    if (putRes?.id) {
      id = putRes.id;
    }
    updateMessagesCallback((prevMessages) => {
      const msgs = [...prevMessages];
      // 替换 loading 消息为实际报告
      for (let i = msgs.length - 1; i >= 0; i--) {
        if (msgs[i].sender === "assistant" && msgs[i].isEnd === false && msgs[i].text === "正在分析报告中...") {
          msgs[i] = {
            id: id,
            sender: "assistant",
            report: reportRes,
            isEnd: true,
            text: reportRes?.outline[0].title || "智慧报告",
          };
          break;
        }
      }
      return msgs;
    });
  } catch (e) {
    console.error("保存问答失败:", e);
  }

  setIsLoading(false);
  setIsProcessing(false);
  setIsPaused(false);
}
