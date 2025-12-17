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

// 验证 mermaid 语法
const validateMermaidSyntax = async (text: string): Promise<boolean> => {
  const mermaidStartMatch = /```mermaid\n([\s\S]*?)$/g.exec(text);
  if (!mermaidStartMatch) {
    console.log("Mermaid验证: 没有找到mermaid代码块，通过验证");
    return true; // 没有 mermaid 代码块，直接通过
  }

  // 检查是否有完整的代码块（有结束标记）
  const completeMatch = /```mermaid\n([\s\S]*?)\n```/g.exec(text);
  let mermaidCode: string;

  if (completeMatch) {
    // 有完整的代码块，截取中间部分
    mermaidCode = completeMatch[1];
    console.log("Mermaid验证: 检查完整代码块:", mermaidCode);
  } else {
    // 没有结束标记，截取到结尾
    mermaidCode = mermaidStartMatch[1];
    console.log("Mermaid验证: 检查不完整代码块:", mermaidCode);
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
    console.log("Mermaid验证: 语法正确，通过验证");
    return true;
  } catch (error) {
    console.log("Mermaid验证: 语法错误，拒绝更新:", error, mermaidCode);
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
  if (!text.trim() || isProcessing) return;

  // 2. 构造 fileNames 数组（只存url用于历史和数据库）
  const fileNames = uploadedFiles.map((f) =>
    f.isImage
      ? { fileName: f.name, url: f.localUrl }
      : { fileName: f.name, url: f.url },
  );

  updateMessagesCallback((prevMessages) => [
    ...prevMessages,
    { sender: "user", text, isEnd: true, fileNames },
    { sender: "loading", text: "...", isEnd: false },
  ]);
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

  // 判断是否有图片
  const hasImage = uploadedFiles.some((f) => f.isImage && f.url?.startsWith("data:image/"));

  let promptMessages: PromptMessage[] = [];
  if (hasImage) {
    // 多模态格式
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
      (messages: PromptMessage[]) => new TextEncoder().encode(JSON.stringify(messages)).length;

    if (getPromptBytes(promptMessages) > MAX_PROMPT_SIZE) {
      const historyAndUser = [{ ...promptObj, content: "" }, ...history, { role: "user", content: text }];
      const usedBytes = getPromptBytes(historyAndUser);
      let remainBytes = MAX_PROMPT_SIZE - usedBytes;
      if (remainBytes < 0) remainBytes = 0;

      // 二分法高效截断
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

    // 计算历史消息的长度
    let totalLength = [promptObj, ...history, { role: "user", content: text }]
      .reduce((sum, message) => sum + message.content.length, 0);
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
      updateMessagesCallback((prevMessages) => [
        ...prevMessages,
        { sender: "user", text, isEnd: true },
        { sender: "loading", text: "请求失败，请检查智能体或网络连接！", isEnd: true },
      ]);
      return;
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder("utf-8");
    let buffer = "";

    setIsLoading(false);

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      const chunk = decoder.decode(value, { stream: true });
      buffer += chunk;

      const lines = buffer.split("\n");
      buffer = lines.pop() || "";

      // Last active time used for pseudo streaming output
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

            // 1. 处理流式 reasoning_content
            if (reasoningContent) {
              if (!thinkStartTime) {
                thinkStartTime = performance.now();
              }
              thinkContent += reasoningContent;
              if (isThinking) thinkEndTime = performance.now();

              const thinkTime = thinkStartTime && thinkEndTime
                ? ((thinkEndTime - thinkStartTime) / 1000).toFixed(2)
                : null;

              // ✅ 添加：流式更新深度思考内容
              updateMessagesCallback((prevMessages) => {
                return [
                  ...prevMessages,
                  { sender: "user", text, isEnd: true, fileNames },
                  {
                    sender: "assistant",
                    text: "", // 正式回答还没开始，所以是空的
                    docs: undefined,
                    think: thinkContent, // 深度思考内容
                    thinkTime: thinkTime ? Number(thinkTime) : undefined,
                    isEnd: false,
                    streaming: true,
                  },
                ];
              });

              // ✅ 添加：流式输出延迟，避免更新过快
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

            // 2. 处理流式 content
            if (content) {
              isThinking = false;

              // 按3字符切块流式显示
              const chunks: string[] = [];
              let chunk = "";
              let tempContent = content;
              while (tempContent.length > 0) {
                if (tempContent.startsWith("\n")) {
                  chunks.push("\n");
                  tempContent = tempContent.slice(1);
                } else {
                  chunk = tempContent.slice(0, 3);
                  chunks.push(chunk);
                  tempContent = tempContent.slice(3);
                }
              }

              for (const chunk of chunks) {
                finalAnswer += chunk;

                // 验证 mermaid 语法后再更新
                const isValid = await validateMermaidSyntax(finalAnswer);
                if (isValid) {

                  updateMessagesCallback((prevMessages) => {
                    return [
                      ...prevMessages,
                      { sender: "user", text, isEnd: true, fileNames },
                      {
                        sender: "assistant",
                        text: finalAnswer,
                        docs: undefined,
                        think: thinkContent,
                        thinkTime: thinkTime ? Number(thinkTime) : undefined,
                        isEnd: false,
                        streaming: true,
                      },
                    ];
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

            // 3. usage 包：token生成速度统计
            if (jsonData.usage && !usageFound) {
              usageFound = true;
              tokenCount = jsonData.usage.completion_tokens ?? jsonData.usage.total_tokens ?? 0;
              const endTime = performance.now();
              const elapsedTime = (endTime - startTime) / 1000;
              const tokenGenerationSpeed = tokenCount && elapsedTime > 0 ? tokenCount / elapsedTime : 0;

              // 发送 token 生成速度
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

    const finalThinkTime = thinkStartTime && thinkEndTime
      ? ((thinkEndTime - thinkStartTime) / 1000).toFixed(2)
      : null;

    const res = await putQuestion.mutateAsync({
      answer: finalAnswer,
      question: text, conversationId,
      knowledgeBaseName: "",
      think: thinkContent,
      thinkTime: finalThinkTime ? Number(finalThinkTime) : undefined,
      fileNames: fileNames,
    });

    updateMessagesCallback((prevMessages) => {
      return [
        ...prevMessages,
        { sender: "user", text, isEnd: true, fileNames },
        {
          id: res.id,
          sender: "assistant",
          text: finalAnswer,
          docs: undefined,
          think: thinkContent,
          thinkTime: finalThinkTime ? Number(finalThinkTime) : thinkContent.length * 0.16,
          isEnd: true,
          streaming: false,
        },
      ];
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
  } catch {
    setIsLoading(false);
    setIsProcessing(false);
    setIsPaused(false);
  }
};
