import { DocItem, Message } from "src/models/message";
import { KnowledgeBase } from "src/types/knowledgeBase";
import { formatToValidJSON, isValidJSON } from "src/utils/jsonUtils";

import { getConversationSummaryUrl, sendQueryUrl } from "../fetchUrls";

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
  abortController: AbortController,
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

  const fileNames = uploadedFiles.map((f) =>
    f.isImage
      ? { fileName: f.name, url: f.localUrl }
      : { fileName: f.name, url: f.url },
  );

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

  // ✅ 修复：只在开始时添加一次用户消息和loading消息
  updateMessagesCallback((prevMessages) => [
    ...prevMessages,
    { sender: "user", text: text, isEnd: true, fileNames: fileNames },
    { sender: "loading", text: "...", isEnd: false },
  ]);
  setUploadedFiles([]);
  scrollToBottom();

  isPausedRef.current = false;
  setIsLoading(true);
  setIsProcessing(true);
  setInputValue("");
  setIsFaqVisible(false);

  const startTime = performance.now();
  let tokenCount: number;

  let thinkContent = "";
  let isThinkCompleted = false;
  let thinkStartTime: number | null = null;
  let thinkEndTime: number | null = null;
  let finalStreamedText = "";

  let lastReferenceData: any = null;

  try {
    const response = await fetch(sendQueryUrl, {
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
      signal: abortController.signal,
    });

    if (response.body === null) {
      // ✅ 修复：只更新最后一条消息（loading -> error）
      updateMessagesCallback((prevMessages) => {
        const newMessages = [...prevMessages];
        // 移除 loading 消息
        if (newMessages.length > 0 && newMessages[newMessages.length - 1].sender === "loading") {
          newMessages.pop();
        }
        // 添加错误消息
        newMessages.push({
          sender: "assistant",
          text: "似乎是您的参数设置或是智能体文档尚未解析成功，请检查智能体是否有解析成功的文档或者重新设置对话参数！",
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
    let allAnswer = "";
    let buffer = "";

    setIsLoading(false);

    while (true) {
      if (isPausedRef.current) break;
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

            if (!jsonData.data?.answer) break;

            const currentAnswer = jsonData.data?.answer || "";
            allAnswer = currentAnswer;

            if (jsonData.data?.reference) {
              lastReferenceData = jsonData.data.reference;
            }

            const thinkStart = currentAnswer.indexOf("<think>");
            const thinkEnd = currentAnswer.indexOf("</think>");

            // 1. 思考阶段流式输出
            if (thinkStart !== -1 && thinkEnd === -1) {
              if (!thinkStartTime) thinkStartTime = performance.now();
              const newThink = currentAnswer.slice(thinkStart + 7);
              let streamed = thinkContent;
              for (let i = streamed.length; i < newThink.length; i += 2) {
                streamed = newThink.slice(0, i + 2);
                thinkContent = streamed;
                // ✅ 修复：只更新最后一条消息
                updateMessagesCallback((prevMessages) => {
                  const newMessages = [...prevMessages];
                  // 移除最后一条消息（loading 或之前的 assistant）
                  if (newMessages.length > 0) {
                    const lastMsg = newMessages[newMessages.length - 1];
                    if (lastMsg.sender === "loading" || lastMsg.sender === "assistant") {
                      newMessages.pop();
                    }
                  }
                  newMessages.push({
                    sender: "assistant",
                    text: "",
                    docs: undefined,
                    think: thinkContent,
                    thinkTime: undefined,
                    isEnd: false,
                  });
                  return newMessages;
                });

                if (Date.now() - last_time < 100) {
                  last_time = Date.now();
                  await new Promise((resolve) => setTimeout(resolve, 50));
                } else {
                  last_time += 50;
                }
              }
              continue;
            }

            // 2. 思考闭合时，流式输出剩余think内容
            if (thinkStart !== -1 && thinkEnd !== -1 && !isThinkCompleted) {
              if (!thinkStartTime) thinkStartTime = performance.now();
              if (!thinkEndTime) thinkEndTime = performance.now();
              const newThink = currentAnswer.slice(thinkStart + 7, thinkEnd);
              let streamed = thinkContent;
              for (let i = streamed.length; i < newThink.length; i += 2) {
                streamed = newThink.slice(0, i + 2);
                thinkContent = streamed;
                // ✅ 修复：只更新最后一条消息
                updateMessagesCallback((prevMessages) => {
                  const newMessages = [...prevMessages];
                  if (newMessages.length > 0) {
                    const lastMsg = newMessages[newMessages.length - 1];
                    if (lastMsg.sender === "loading" || lastMsg.sender === "assistant") {
                      newMessages.pop();
                    }
                  }
                  newMessages.push({
                    sender: "assistant",
                    text: "",
                    docs: undefined,
                    think: thinkContent,
                    thinkTime: undefined,
                    isEnd: false,
                  });
                  return newMessages;
                });
                if (Date.now() - last_time < 100) {
                  last_time = Date.now();
                  await new Promise((resolve) => setTimeout(resolve, 50));
                } else {
                  last_time += 50;
                }
              }
              isThinkCompleted = true;
              thinkEndTime = performance.now();
            }

            // 3. 正文阶段流式输出
            if (isThinkCompleted || (thinkStart === -1 && thinkEnd === -1)) {
              const thinkTime = thinkStartTime && thinkEndTime
                ? Number(((thinkEndTime - thinkStartTime) / 1000).toFixed(2))
                : undefined;

              const streamText = currentAnswer.replace(/.*?<\/think>/s, "");

              if (streamText.length > finalStreamedText.length) {
                const newChunk = streamText.slice(finalStreamedText.length);
                finalStreamedText += newChunk;

                for (let i = 0; i < newChunk.length; i += 3) {
                  // ✅ 修复：只更新最后一条消息
                  updateMessagesCallback((prevMessages) => {
                    const newMessages = [...prevMessages];
                    if (newMessages.length > 0) {
                      const lastMsg = newMessages[newMessages.length - 1];
                      if (lastMsg.sender === "loading" || lastMsg.sender === "assistant") {
                        newMessages.pop();
                      }
                    }
                    newMessages.push({
                      sender: "assistant",
                      text: finalStreamedText.slice(0, finalStreamedText.length - newChunk.length + i + 3),
                      docs: undefined,
                      think: thinkContent,
                      thinkTime: thinkTime,
                      isEnd: false,
                    });
                    return newMessages;
                  });
                  if (Date.now() - last_time < 100) {
                    last_time = Date.now();
                    await new Promise((resolve) => setTimeout(resolve, 50));
                  } else {
                    last_time += 50;
                  }
                }
              }
            }

          } catch {
            // JSON parse error, skip malformed line
          }
        }
      }
    }

    // 生成对话标题
    if (messages.length === 0) {
      try {
        const titleResponse = await fetch(getConversationSummaryUrl, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ question: text, conversation: allAnswer }),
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

    // ========== 关键修复：保留后端返回的 image_base64 ==========
    let docsData: DocItem[] | undefined = undefined;

    if (lastReferenceData?.chunks && lastReferenceData.chunks.length > 0) {
      const docIdToKbName: Record<string, string> = {};
      if (lastReferenceData.doc_aggs) {
        lastReferenceData.doc_aggs.forEach((agg: any) => {
          if (agg.doc_id && agg.kb_name) {
            docIdToKbName[agg.doc_id] = agg.kb_name;
          }
        });
      }

      docsData = lastReferenceData.chunks.map((chunk: any): DocItem => {
        return {
          content_ltks: chunk.content_with_weight || chunk.content_ltks || "",
          img_id: chunk.img_id || null,
          image_base64: chunk.image_base64 || chunk.img_base64 || null,
          docName: chunk.doc_name || "",
          kb_name: docIdToKbName[chunk.doc_id] || undefined,
          chunk_name: chunk.chunk_name || "",
        };
      });
    }

    const finalThinkTime = thinkStartTime && thinkEndTime
      ? Number(((thinkEndTime - thinkStartTime) / 1000).toFixed(2))
      : thinkContent.length > 0 ? Number((thinkContent.length * 0.16).toFixed(2)) : undefined;

    // User paused — mark current message as ended, skip DB save
    if (isPausedRef.current) {
      updateMessagesCallback((prevMessages) => {
        const newMessages = [...prevMessages];
        if (newMessages.length > 0) {
          const lastMsg = newMessages[newMessages.length - 1];
          if (lastMsg.sender === "loading" || lastMsg.sender === "assistant") {
            newMessages[newMessages.length - 1] = { ...lastMsg, isEnd: true };
          }
        }
        return newMessages;
      });
      setIsLoading(false);
      setIsProcessing(false);
      return;
    }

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

    let sanitizedDocs: DocItem[] | undefined;
    if (docsData) {
      sanitizedDocs = docsData.map((doc): DocItem => ({
        content_ltks: doc.content_ltks || "",
        img_id: doc.img_id || null,
        image_base64: "",
        docName: doc.docName || "",
        kb_name: doc.kb_name,
        chunk_name: doc.chunk_name || "",
      }));
    }

    try {
      const putRes = await putQuestion.mutateAsync({
        answer: allAnswer.replace(/<think>.*?<\/think>/s, ""),
        question: text,
        knowledgeBaseName,
        conversationId,
        think: thinkContent,
        docs: sanitizedDocs,
        thinkTime: finalThinkTime,
        fileNames: fileNames,
      });

      // ✅ 修复：最终更新，只替换最后一条消息
      updateMessagesCallback((prevMessages) => {
        const newMessages = [...prevMessages];
        // 移除最后一条消息（loading 或之前的 assistant）
        if (newMessages.length > 0) {
          const lastMsg = newMessages[newMessages.length - 1];
          if (lastMsg.sender === "loading" || lastMsg.sender === "assistant") {
            newMessages.pop();
          }
        }
        newMessages.push({
          id: putRes.id,
          sender: "assistant",
          text: allAnswer.replace(/<think>.*?<\/think>/s, ""),
          docs: docsData,
          think: thinkContent,
          thinkTime: finalThinkTime,
          isEnd: true,
        });
        return newMessages;
      });

    } catch (error) {
      console.error("保存问题和答案时发生错误:", error);
    }

  } catch (error: any) {
    if (error.name === "AbortError") {
      // Intentional abort (pause) — streaming handler already marked message as ended
      setIsLoading(false);
      setIsProcessing(false);
      return;
    }

    console.error(error);
    await putNoAnswer.mutateAsync({
      question: text,
      knowledgeBaseName,
    });

    updateMessagesCallback((prevMessages) => {
      const newMessages = [...prevMessages];
      if (newMessages.length > 0) {
        const lastMsg = newMessages[newMessages.length - 1];
        if (lastMsg.sender === "loading" || lastMsg.sender === "assistant") {
          newMessages.pop();
        }
      }
      newMessages.push({
        sender: "assistant",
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
