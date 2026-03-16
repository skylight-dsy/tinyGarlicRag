import mermaid from "mermaid";
import { Message } from "src/models/message";
import { Conversation } from "src/types/knowledgeBase";
import { formatToValidJSON, isValidJSON } from "src/utils/jsonUtils";

import { getConversationSummaryUrl } from "../fetchUrls";
import { urlBuilder } from "../fetchUrls";

const MAX_TOKEN_LENGTH = Number(process.env.NEXT_PUBLIC_MAX_TOKEN_LENGTH) || 53000;

interface History {
  role: string;
  content: string;
}

const validateMermaidSyntax = async (text: string): Promise<boolean> => {
  const mermaidStartMatch = /```mermaid\n([\s\S]*?)$/g.exec(text);
  if (!mermaidStartMatch) {
    return true;
  }

  const completeMatch = /```mermaid\n([\s\S]*?)\n```/g.exec(text);
  let mermaidCode: string;

  if (completeMatch) {
    mermaidCode = completeMatch[1];
  } else {
    mermaidCode = mermaidStartMatch[1];
  }

  try {
    const tempDiv = document.createElement("div");
    tempDiv.style.visibility = "hidden";
    tempDiv.style.position = "absolute";
    tempDiv.style.top = "-9999px";
    document.body.appendChild(tempDiv);

    tempDiv.innerHTML = mermaidCode;
    await mermaid.run({ nodes: [tempDiv], suppressErrors: false });
    document.body.removeChild(tempDiv);
    return true;
  } catch (error) {
    return false;
  }
};

interface PromptContentText {
  type: "text";
  text: string;
}
interface PromptContentImage {
  type: "image_url";
  image_url: { url: string };
}
type PromptContent = PromptContentText | PromptContentImage;

interface PromptMessage {
  role: string;
  content: string | PromptContent[];
}

export const handleSendWithModel = async (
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
  model: string,
  renameConversation: any,
  setKnowledgeBases: any,
  setDirectModelConversations: React.Dispatch<React.SetStateAction<Conversation[]>>,
  setUploadedFiles: React.Dispatch<React.SetStateAction<any[]>>,
  uploadResult: string[],
  uploadedFiles: any[],
) => {
  console.log("=== handleSendWithModel START ===");
  console.log("text:", text);
  console.log("messages param length:", messages.length);

  if (!text.trim() || isProcessing) {
    console.log("Early return: empty text or isProcessing");
    return;
  }

  const fileNames = uploadedFiles.map((f) =>
    f.isImage
      ? { fileName: f.name, url: f.localUrl }
      : { fileName: f.name, url: f.url },
  );

  updateMessagesCallback((prevMessages) => {
    console.log("=== Initial updateMessagesCallback ===");
    console.log("prevMessages length:", prevMessages.length);
    console.log("prevMessages senders:", prevMessages.map((m) => m.sender));

    const result: Message[] = [
      ...prevMessages,
      { sender: "user" as const, text, isEnd: true, fileNames },
      { sender: "loading" as const, text: "...", isEnd: false },
    ];

    console.log("result length:", result.length);
    console.log("result senders:", result.map((m) => m.sender));
    return result;
  });

  setUploadedFiles([]);
  scrollToBottom();

  isPausedRef.current = false;
  setIsLoading(true);
  setIsProcessing(true);
  setInputValue("");
  setIsFaqVisible(false);

  const url = urlBuilder.build("/api/sendQueryToModel");
  abortControllerRef.current = new AbortController();
  let thinkContent = "";
  let finalAnswer = "";
  let isThinking = true;
  let thinkStartTime: number | null = null;
  let thinkEndTime: number | null = null;

  const hasImage = uploadedFiles.some((f) => f.isImage && f.url?.startsWith("data:image/"));

  let promptMessages: PromptMessage[] = [];
  if (hasImage) {
    const contentArr: PromptContent[] = [];
    if (text.trim()) {
      contentArr.push({ type: "text", text: text.trim() });
    }
    uploadedFiles.forEach((f) => {
      if (f.isImage && f.url) {
        contentArr.push({
          type: "image_url",
          image_url: { url: f.url },
        });
      }
    });
    promptMessages = [
      {
        role: "user",
        content: contentArr,
      },
    ];
  } else {
    let fileInfoStr = "";
    if (fileNames.length > 0) {
      for (let i = 0; i < fileNames.length; i++) {
        fileInfoStr += `文件${i + 1}的文件名是：${fileNames[i].fileName}\n`;
        fileInfoStr += `文件${i + 1}的内容是：${uploadResult[i] || ""}\n\n`;
      }
    }

    const MAX_PROMPT_SIZE = 50 * 1024;

    const promptObj = {
      "role": "system",
      "content":
        (process.env.NEXT_PUBLIC_SYSTEM_PROMPT || "你是AI助手,为用户提供帮助") +
        (fileNames.length > 0
          ? `用户上传了${fileNames.length}个文件。\n${fileInfoStr}`
          : ""),
    };
    promptMessages = [promptObj, ...history, { role: "user", content: text }];

    const getPromptBytes =
      (msgs: PromptMessage[]) => new TextEncoder().encode(JSON.stringify(msgs)).length;

    if (getPromptBytes(promptMessages) > MAX_PROMPT_SIZE) {
      const content = promptObj.content;
      let truncatedContent = content;
      let left = 0, right = content.length;
      while (left < right) {
        const mid = Math.floor((left + right) / 2);
        const tryContent = content.slice(0, mid);
        const tryPrompt = [{ ...promptObj, content: tryContent }, ...history, { role: "user", content: text }];
        if (getPromptBytes(tryPrompt) <= MAX_PROMPT_SIZE) {
          left = mid + 1;
          truncatedContent = tryContent;
        } else {
          right = mid;
        }
      }
      promptObj.content = truncatedContent;
      promptMessages = [promptObj, ...history, { role: "user", content: text }];
    }

    let totalLength = [promptObj, ...history, { role: "user", content: text }]
      .reduce((sum, message) => sum + (typeof message.content === "string" ? message.content.length : 0), 0);
    while (totalLength > MAX_TOKEN_LENGTH && history.length > 0) {
      const removedMessage = history.shift();
      if (removedMessage) {
        totalLength -= removedMessage.content.length;
      }
    }
  }

  try {
    const startTime = performance.now();
    let tokenCount = 0;
    let usageFound = false;

    const response = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        conversation_id: conversationId,
        api_key: apiKey,
        messages: promptMessages,
        model,
        uploadResult,
        uploadedFiles,
      }),
      signal: abortControllerRef.current.signal,
    });

    if (response.body === null) {
      updateMessagesCallback((prevMessages) => {
        console.log("=== Error response updateMessagesCallback ===");
        const newMessages = [...prevMessages];
        if (newMessages.length > 0 && newMessages[newMessages.length - 1].sender === "loading") {
          newMessages.pop();
        }
        newMessages.push({
          sender: "assistant" as const,
          text: "请求失败，请检查智能体或网络连接！",
          isEnd: true,
        });
        return newMessages;
      });
      setIsLoading(false);
      setIsProcessing(false);
      return;
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder("utf-8");
    let buffer = "";

    setIsLoading(false);

    let streamUpdateCount = 0;

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      const chunk = decoder.decode(value, { stream: true });
      buffer += chunk;

      const lines = buffer.split("\n");
      buffer = lines.pop() || "";

      let last_time = Date.now();

      for (const line of lines) {
        if (line.startsWith("data:")) {
          const jsonDataString = line.slice(5).trim();
          const validJsonString = isValidJSON(jsonDataString)
            ? jsonDataString
            : formatToValidJSON(jsonDataString);

          try {
            const jsonData = JSON.parse(validJsonString);
            const delta = jsonData?.choices?.[0]?.delta || {};
            const reasoningContent = delta.reasoning_content || "";
            const content = delta.content || "";

            if (reasoningContent) {
              if (!thinkStartTime) {
                thinkStartTime = performance.now();
              }
              thinkContent += reasoningContent;
              if (isThinking) thinkEndTime = performance.now();

              const thinkTime = thinkStartTime && thinkEndTime
                ? ((thinkEndTime - thinkStartTime) / 1000).toFixed(2)
                : null;

              streamUpdateCount++;
              updateMessagesCallback((prevMessages) => {
                if (streamUpdateCount <= 3) {
                  console.log(`=== Stream think update #${streamUpdateCount} ===`);
                  console.log("prevMessages length:", prevMessages.length);
                  console.log("prevMessages senders:", prevMessages.map((m) => m.sender));
                }

                const newMessages = [...prevMessages];
                if (newMessages.length > 0) {
                  const lastMsg = newMessages[newMessages.length - 1];
                  if (lastMsg.sender === "loading" || lastMsg.sender === "assistant") {
                    newMessages.pop();
                  }
                }
                newMessages.push({
                  sender: "assistant" as const,
                  text: "",
                  docs: undefined,
                  think: thinkContent,
                  thinkTime: thinkTime ? Number(thinkTime) : undefined,
                  isEnd: false,
                  streaming: true,
                });

                if (streamUpdateCount <= 3) {
                  console.log("newMessages length:", newMessages.length);
                  console.log("newMessages senders:", newMessages.map((m) => m.sender));
                }

                return newMessages;
              });

              if (Date.now() - last_time < 100) {
                last_time = Date.now();
                await new Promise((resolve) => setTimeout(resolve, 50));
              } else {
                last_time += 50;
              }
            }

            const thinkTime = thinkStartTime && thinkEndTime
              ? ((thinkEndTime - thinkStartTime) / 1000).toFixed(2)
              : null;

            if (content) {
              isThinking = false;

              const chunks: string[] = [];
              let tempContent = content;
              while (tempContent.length > 0) {
                if (tempContent.startsWith("\n")) {
                  chunks.push("\n");
                  tempContent = tempContent.slice(1);
                } else {
                  const chunkPart = tempContent.slice(0, 3);
                  chunks.push(chunkPart);
                  tempContent = tempContent.slice(3);
                }
              }

              for (const chunkPart of chunks) {
                finalAnswer += chunkPart;

                const isValid = await validateMermaidSyntax(finalAnswer);
                if (isValid) {
                  streamUpdateCount++;
                  updateMessagesCallback((prevMessages) => {
                    if (streamUpdateCount <= 5) {
                      console.log(`=== Stream content update #${streamUpdateCount} ===`);
                      console.log("prevMessages length:", prevMessages.length);
                      console.log("prevMessages senders:", prevMessages.map((m) => m.sender));
                    }

                    const newMessages = [...prevMessages];
                    if (newMessages.length > 0) {
                      const lastMsg = newMessages[newMessages.length - 1];
                      if (lastMsg.sender === "loading" || lastMsg.sender === "assistant") {
                        newMessages.pop();
                      }
                    }
                    newMessages.push({
                      sender: "assistant" as const,
                      text: finalAnswer,
                      docs: undefined,
                      think: thinkContent,
                      thinkTime: thinkTime ? Number(thinkTime) : undefined,
                      isEnd: false,
                      streaming: true,
                    });

                    if (streamUpdateCount <= 5) {
                      console.log("newMessages length:", newMessages.length);
                      console.log("newMessages senders:", newMessages.map((m) => m.sender));
                    }

                    return newMessages;
                  });
                }

                if (Date.now() - last_time < 100) {
                  last_time = Date.now();
                  await new Promise((resolve) => setTimeout(resolve, 50));
                } else {
                  last_time += 50;
                }
              }
            }

            if (jsonData.usage && !usageFound) {
              usageFound = true;
              tokenCount = jsonData.usage.completion_tokens ?? jsonData.usage.total_tokens ?? 0;
              const endTime = performance.now();
              const elapsedTime = (endTime - startTime) / 1000;
              const tokenGenerationSpeed = tokenCount && elapsedTime > 0 ? tokenCount / elapsedTime : 0;

              putSpeed.mutateAsync({
                knowledgeBaseName,
                conversationCreateTime: new Date(),
                tokenGenerationSpeed,
              });
            }

          } catch (error: any) {
            console.log("JSON解析错误：" + error?.message);
          }
        }
      }
    }

    console.log("=== Stream finished, total updates:", streamUpdateCount, "===");

    const finalThinkTime = thinkStartTime && thinkEndTime
      ? ((thinkEndTime - thinkStartTime) / 1000).toFixed(2)
      : null;

    const res = await putQuestion.mutateAsync({
      answer: finalAnswer,
      question: text,
      conversationId,
      knowledgeBaseName: "",
      think: thinkContent,
      thinkTime: finalThinkTime ? Number(finalThinkTime) : undefined,
      fileNames: fileNames,
    });

    updateMessagesCallback((prevMessages) => {
      console.log("=== Final updateMessagesCallback ===");
      console.log("prevMessages length:", prevMessages.length);
      console.log("prevMessages senders:", prevMessages.map((m) => m.sender));

      const newMessages = [...prevMessages];
      if (newMessages.length > 0) {
        const lastMsg = newMessages[newMessages.length - 1];
        if (lastMsg.sender === "loading" || lastMsg.sender === "assistant") {
          newMessages.pop();
        }
      }
      newMessages.push({
        id: res.id,
        sender: "assistant" as const,
        text: finalAnswer,
        docs: undefined,
        think: thinkContent,
        thinkTime: finalThinkTime ? Number(finalThinkTime) : thinkContent.length * 0.16,
        isEnd: true,
        streaming: false,
      });

      console.log("newMessages length:", newMessages.length);
      console.log("newMessages senders:", newMessages.map((m) => m.sender));

      return newMessages;
    });

    if (messages.length == 0) {
      try {
        const titleResponse = await fetch(getConversationSummaryUrl, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ question: text, conversation: finalAnswer }),
        });

        const data = await titleResponse.json();

        if (titleResponse.ok && data.title) {
          await renameConversation.mutateAsync({
            conversationId,
            newName: data.title,
          });

          setDirectModelConversations((prevConversations: Conversation[]) =>
            prevConversations.map((conv) =>
              conv.id === conversationId ? { ...conv, name: data.title } : conv,
            ),
          );
        }
      } catch (error) {
        console.error("生成标题失败:", error);
      }
    }

    setIsProcessing(false);
    setIsPaused(false);
    console.log("=== handleSendWithModel END ===");

  } catch (error) {
    console.log("=== handleSendWithModel ERROR ===", error);

    updateMessagesCallback((prevMessages) => {
      const newMessages = [...prevMessages];
      if (newMessages.length > 0) {
        const lastMsg = newMessages[newMessages.length - 1];
        if (lastMsg.sender === "loading" || lastMsg.sender === "assistant") {
          newMessages.pop();
        }
      }
      newMessages.push({
        sender: "assistant" as const,
        text: "抱歉，发生了错误，请重试。",
        isEnd: true,
      });
      return newMessages;
    });

    setIsLoading(false);
    setIsProcessing(false);
    setIsPaused(false);
  }
};
