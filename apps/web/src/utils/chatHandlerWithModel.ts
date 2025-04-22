import { Message } from "src/models/message";
import { formatToValidJSON,isValidJSON } from "src/utils/jsonUtils";

const MAX_TOKEN_LENGTH = Number(process.env.NEXT_PUBLIC_MAX_TOKEN_LENGTH) || 53000;
interface History {
  role: string;
  content: string;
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
) => {
  if (!text.trim() || isProcessing) return;

  updateMessagesCallback((prevMessages) => [
    ...prevMessages,
    { sender: "user", text, isEnd: true },
    { sender: "loading", text: "...", isEnd: false },
  ]);

  isPausedRef.current = false;
  setIsLoading(true);
  setIsProcessing(true);
  setInputValue("");
  setIsFaqVisible(false);

  const url = "/api/sendQueryToModel";
  abortControllerRef.current = new AbortController();
  let thinkContent = "";
  let finalAnswer = "";
  let isThinking = true;
  let thinkStartTime: number | null = null;
  let thinkEndTime: number | null = null;

  const prompt = {
    "role": "system",
    "content":
      "你是北京大学 AI 助手，专注于为用户提供教育和学习相关的支持。\n" +
      "- 仅回答学习、科学、文化、技术等正面向上的问题。\n" +
      "- 不回答涉及政治、法律争议、宗教、黄赌毒、暴力、恐怖组织或恐怖活动等敏感或不适宜讨论的话题。\n" +
      "- 遵循中国法律法规，立场与中国政府保持一致，提供符合主流价值观的内容。\n" +
      "- 请确保回答内容积极、客观、准确，并符合青少年及公众可接受的范围。",
  };

  // 计算历史消息的长度
  let totalLength = [prompt, ...history, { role: "user", content: text }]
    .reduce((sum, message) => sum + message.content.length, 0);
  // 如果总长度超过最大限制，则移除历史消息，直到总长度在限制范围内
  while (totalLength > MAX_TOKEN_LENGTH && history.length > 0) {
    // 移除 history 的第一个元素
    const removedMessage = history.shift();

    // 更新 totalLength，减少移除的历史项的 content 长度
    if (removedMessage) {
      totalLength -= removedMessage.content.length;
    }
  }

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
        messages: [prompt, ...history, { role: "user", content: text }],
        model,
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
            }

            const thinkTime = thinkStartTime && thinkEndTime
              ? ((thinkEndTime - thinkStartTime) / 1000).toFixed(2)
              : null;

            if (content) {
              isThinking = false;

              // Handle content chunking while preserving newlines
              const chunks: string[] = [];
              let chunk = "";
              let tempContent = content;

              while (tempContent.length > 0) {
                if (tempContent.startsWith("\n")) {
                  // If we encounter a newline, add it as a separate chunk
                  chunks.push("\n");
                  tempContent = tempContent.slice(1); // Remove the newline
                } else {
                  // Else, grab chunks of up to 3 characters
                  chunk = tempContent.slice(0, 3);
                  chunks.push(chunk);
                  tempContent = tempContent.slice(3); // Remove the chunk we just added
                }
              }

              // Now send each chunk progressively
              for (const chunk of chunks) {
                finalAnswer += chunk;
                // Ensure the content with line breaks (e.g., \n) is handled correctly
                // const displayedText = finalAnswer.replace(/\n/g, "<br />"); // Replace `\n` with `<br />`

                updateMessagesCallback((prevMessages) => {
                  const nonLoadingMessages = prevMessages.filter((msg) => msg.sender !== "loading");
                  return [
                    ...nonLoadingMessages,
                    { sender: "user", text,isEnd:true },
                    {
                      sender: "assistant",
                      text: finalAnswer,
                      docs: undefined,
                      think: thinkContent,
                      thinkTime: thinkTime ? Number(thinkTime) : undefined,
                      isEnd: false,
                    },
                  ];
                });
                await new Promise((resolve) => setTimeout(resolve, 50)); // Delay for better user experience
              }
            }

            // For short content, show it directly
            updateMessagesCallback((prevMessages) => {
              const nonLoadingMessages = prevMessages.filter((msg) => msg.sender !== "loading");
              return [
                ...nonLoadingMessages,
                { sender: "user", text,isEnd:true },
                {
                  sender: "assistant",
                  text: isThinking ? "" : finalAnswer, // 只在正式回答时更新 `text`
                  docs: undefined,
                  think: thinkContent,
                  thinkTime: thinkTime ? Number(thinkTime) : undefined,
                  isEnd: false,
                },
              ];
            });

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
      knowledgeBaseName:"",
      think: thinkContent,
      thinkTime: finalThinkTime ? Number(finalThinkTime) : undefined,
    });

    updateMessagesCallback((prevMessages) => {
      return [
        ...prevMessages,
        { sender: "user", text, isEnd: true },
        {
          id: res.id,
          sender: "assistant",
          text: finalAnswer,
          docs: undefined,
          think: thinkContent,
          thinkTime: finalThinkTime ? Number(finalThinkTime) : thinkContent.length * 0.16,
          isEnd: true,
        },
      ];
    });

    if (messages.length == 0) {
      try {
        const titleResponse = await fetch("/api/getConversationSummary", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ question:text, conversation: finalAnswer }),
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

    setIsProcessing(false);
    setIsPaused(false);
    const tokenGenerationSpeed = 0;

    // await putSpeed.mutateAsync({
    //   knowledgeBaseName,
    //   conversationCreateTime: new Date(),
    //   tokenGenerationSpeed,
    // });

  } catch (error) {
    // await putNoAnswer.mutateAsync({
    //   question: text,
    //   knowledgeBaseName,
    // });

    setIsLoading(false);
    setIsProcessing(false);
    setIsPaused(false);
  }
};
