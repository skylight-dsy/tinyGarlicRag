import { DocItem, Message } from "src/models/message";
import { KnowledgeBase } from "src/types/knowledgeBase";
import { formatToValidJSON,isValidJSON } from "src/utils/jsonUtils";

import { SSEParser,StreamProcessor } from "./streamUtils";

interface History {
  role: string;
  content: string;
}

export const handleSend = async (
  text: string,
  isProcessing: boolean,
  setIsLoading: (isLoading: boolean) => void,
  setIsProcessing: (isProcessing: boolean) => void,
  setInputValue: (value: string) => void,
  isPausedRef: React.MutableRefObject<boolean>,
  updateMessagesCallback: (callback: (prevMessages: Message[]) => Message[]) => void,
  messages: Message[],
  setIsFaqVisible: (isVisible: boolean) => void,
  abortControllerRef: React.MutableRefObject<AbortController | null>,
  scrollToBottom: () => void,
  setIsPaused: (isPaused: boolean) => void,
  knowledgeBaseName: string,
  putQuestion: any,
  putSpeed: any,
  putNoAnswer: any,
  conversationId: string,
  apiKey: string,
  history: History[],
  renameConversation: any,
  setKnowledgeBases: React.Dispatch<React.SetStateAction<KnowledgeBase[]>>,
  setUploadedFiles: React.Dispatch<React.SetStateAction<any[]>>,
  uploadedFiles: any[],
  uploadResult: string[],
) => {
  if (!text.trim() || isProcessing) {
    return;
  }

  // 1. 构造 fileNames 数组（对象形式，带 url）
  const fileNames = uploadedFiles.map((f) =>
    f.isImage
      ? { fileName: f.name, url: f.localUrl }
      : { fileName: f.name, url: f.url },
  );

  // 2. fileInfoStr 用 fileNames[i].fileName
  let fileInfoStr = "";
  if (uploadedFiles.length > 0) {
    for (let i = 0; i < fileNames.length; i++) {
      fileInfoStr += `文件${i + 1}的文件名是：${fileNames[i].fileName}\n`;
      fileInfoStr += `文件${i + 1}的内容是：${uploadResult[i] || ""}\n\n`;
    }
  }


  let prompt = uploadedFiles.length > 0
    ? `你是一个问答助手，要根据用户的问题，与文件中的内容进行对话,用户的问题是：${text}
现在用户上传了${fileNames.length}个文件。
${fileInfoStr}
${text}`
    : text;

  // 限制 prompt 不超过 50KB
  const MAX_PROMPT_SIZE = 50 * 1024;
  const getPromptBytes = (str: string) => new TextEncoder().encode(str).length;
  if (getPromptBytes(prompt) > MAX_PROMPT_SIZE) {
    let left = 0, right = prompt.length, truncated = prompt;
    while (left < right) {
      const mid = Math.floor((left + right) / 2);
      const tryStr = prompt.slice(0, mid);
      if (getPromptBytes(tryStr) <= MAX_PROMPT_SIZE) {
        left = mid + 1;
        truncated = tryStr;
      } else {
        right = mid;
      }
    }
    prompt = truncated;
  }

  updateMessagesCallback((prevMessages) => [
    ...prevMessages,
    { sender: "user", text:text, isEnd: true,fileNames: fileNames },
    { sender: "loading", text: "...", isEnd: false },
  ]);
  setUploadedFiles([]);
  scrollToBottom();

  isPausedRef.current = false;
  setIsLoading(true);
  setIsProcessing(true);
  setInputValue("");
  setIsFaqVisible(false);

  const url = "/api/sendQuery";
  abortControllerRef.current = new AbortController();
  const startTime = performance.now();
  let tokenCount: number;

  // 用于存储think内容
  let thinkContent = "";
  let isThinkCompleted = false;
  let thinkStartTime: number | null = null;
  let thinkEndTime: number | null = null;

  try {
    const response = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        conversation_id: conversationId,
        api_key: apiKey,
        messages: [{ role: "user", content: prompt }],
        history: history,
        uploadResult: uploadResult,
      }),
      signal: abortControllerRef.current.signal,
    });

    if (response.body === null) {
      updateMessagesCallback((prevMessages) => [
        ...prevMessages,
        { sender: "user", text, isEnd: true,fileNames:fileNames },
        { sender: "loading",
          text: "似乎是您的参数设置或是智能体文档尚未解析成功，请检查智能体是否有解析成功的文档或者重新设置对话参数！" ,isEnd: true },
      ]);
      return;
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder("utf-8");
    let allAnswer = "";

    setIsLoading(false);

    // 创建流式处理器
    const streamProcessor = new StreamProcessor((char: string) => {
      allAnswer += char;

      const thinkTime = thinkStartTime && thinkEndTime
        ? Number(((thinkEndTime - thinkStartTime) / 1000).toFixed(2))
        : undefined;

      // 更新UI显示
      updateMessagesCallback((prevMessages) => {
        return [
          ...prevMessages,
          { sender: "user", text, isEnd: true, fileNames },
          {
            sender: "assistant",
            text: isThinkCompleted || !thinkContent ? allAnswer.replace(/<think>.*?<\/think>/s, "") : "",
            docs: undefined,
            think: thinkContent,
            thinkTime,
            isEnd: false,
          },
        ];
      });
      scrollToBottom();
    }, 30); // 每30ms显示一个字符

    // 创建SSE解析器
    const sseParser = new SSEParser((jsonData) => {
      if (!jsonData.data?.answer) return;

      const currentAnswer = jsonData.data?.answer || "";

      // 处理think内容
      if (currentAnswer.includes("<think>") || thinkContent) {
        if (!thinkStartTime) {
          thinkStartTime = performance.now();
        }
        const thinkContentMatch = /<think>(.*?)<\/think>/s.exec(currentAnswer);
        if (thinkContentMatch) {
          thinkContent += thinkContentMatch[1];
          isThinkCompleted = true;
        } else {
          thinkContent += currentAnswer.replace(/<\/?think>/g, "");
          thinkEndTime = performance.now();
        }
      }

      // 计算新增的内容
      const newContent = currentAnswer.slice(allAnswer.length);
      if (newContent) {
        // 将新内容添加到流式处理器
        streamProcessor.addContent(newContent);
      }
    });

    try {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        const chunk = decoder.decode(value, { stream: true });

        // 使用SSE解析器处理数据块
        sseParser.processChunk(chunk);
      }

      // 等待流式处理完成
      await new Promise((resolve) => setTimeout(resolve, 200));
    } catch (error: any) {
      console.log("流处理错误：" + error?.message);
    }


    if (messages.length == 0) {
      try {
        const titleResponse = await fetch("/api/getConversationSummary", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ question:text, conversation: allAnswer }),
        });

        const data = await titleResponse.json();

        if (titleResponse.ok && data.title) {
          await renameConversation.mutateAsync({
            conversationId,
            newName: data.title,
          });

          setKnowledgeBases((prev) =>
            prev.map((kb) => ({
              ...kb,
              conversations: kb.conversations.map((conv) =>
                conv.id === conversationId ? { ...conv, name: data.title } : conv,
              ),
            })),
          );
        }
      } catch (error) {
        console.error("生成标题失败:", error);
      }
    }

    let docsData: DocItem[] | undefined = undefined;

    try {
      const docsResponse = await fetch(`/api/getLastReference?conversationId=${conversationId}`, {
        method: "GET",
      });

      if (!docsResponse.ok) {
        throw new Error(`获取引用数据失败: ${docsResponse.statusText}`);
      }

      docsData = await docsResponse.json();
    } catch (error) {
      console.error("获取引用数据时发生错误:", error);

      // 即使引用数据获取失败，也不会影响其他流程
      docsData = undefined; // 设置引用数据为 null，继续后续流程
    }

    // const docsData = undefined;

    // 计算最终思考时间
    const finalThinkTime = thinkStartTime && thinkEndTime
      ? Number(((thinkEndTime - thinkStartTime) / 1000).toFixed(2))
      : thinkContent.length > 0 ? Number((thinkContent.length * 0.16).toFixed(2)) : undefined;
    // 更新最终答案和引用数据

    setIsProcessing(false);
    setIsPaused(false);

    tokenCount = allAnswer.length;

    const endTime = performance.now();
    const elapsedTime = (endTime - startTime) / 1000;
    const tokenGenerationSpeed = tokenCount / elapsedTime;

    await putSpeed.mutateAsync({
      knowledgeBaseName,
      conversationCreateTime: new Date(),
      tokenGenerationSpeed,
    });
    let sanitizedDocs;
    if (docsData) {
    // 处理引用数据
      sanitizedDocs = docsData.map((doc: any) => ({
        ...doc,
        image_base64: "", // 清空 Base64 数据
      }));
    }

    // 处理最终答案
    try {
      const putRes = await putQuestion.mutateAsync({
        answer: allAnswer.replace(/<think>.*?<\/think>/s, ""),
        question: text,
        knowledgeBaseName,
        conversationId,
        think: thinkContent,
        docs: sanitizedDocs, // 确保 image_base64 已清空
        thinkTime: finalThinkTime,
        fileNames:fileNames,
      });
      updateMessagesCallback((prevMessages) => {
        return [
          ...prevMessages,
          { sender: "user", text, isEnd: true,fileNames:fileNames },
          {
            id: putRes.id,
            sender: "assistant",
            text: allAnswer.replace(/<think>.*?<\/think>/s, ""),
            docs: docsData, think: thinkContent, thinkTime: finalThinkTime,isEnd: true },
        ];
      });

    } catch (error) {
      console.error("保存问题和答案时发生错误:", error);
    }

  } catch (error) {
    console.error(error);
    await putNoAnswer.mutateAsync({
      question: text,
      knowledgeBaseName,
    });

    setIsLoading(false);
    setIsProcessing(false);
    setIsPaused(false);
  }
};
