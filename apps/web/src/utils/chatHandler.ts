import { Message } from "src/models/message";
import { formatToValidJSON,isValidJSON } from "src/utils/jsonUtils";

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
) => {
  if (!text.trim() || isProcessing) {
    return;
  }

  // 立即将用户的消息和加载消息添加到 messages 中
  updateMessagesCallback((prevMessages) => [
    ...prevMessages,
    { sender: "user", text },
    { sender: "loading", text: "小蒜思考中..." },
  ]);

  // 设置初始状态
  isPausedRef.current = false;
  setIsLoading(true);
  setIsProcessing(true);
  setInputValue("");
  setIsFaqVisible(false);

  const url = "/api/sendQuery";
  abortControllerRef.current = new AbortController();
  const startTime = performance.now();
  const tokenCount = 0;

  try {
    const response = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        conversation_id: conversationId,
        api_key:apiKey,
        messages: [{ role: "user", content: text }],
      }),
      signal: abortControllerRef.current.signal,
    });

    if (response.body === null) return;

    const reader = response.body.getReader();
    const decoder = new TextDecoder("utf-8");
    let allAnswer = "";
    let docs = "";
    let buffer = "";

    setIsLoading(false);

    // 逐行读取数据流

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      const chunk = decoder.decode(value, { stream: true });
      buffer += chunk; // 将当前读取的 chunk 添加到缓冲区

      const lines = buffer.split("\n"); // 按行分割数据
      buffer = lines.pop() || ""; // 未完成的行保留在缓冲区中

      for (const line of lines) {
        if (line.startsWith("data:")) {
          const jsonDataString = line.slice(5).trim(); // 移除 "data: " 前缀

          const validJsonString = isValidJSON(jsonDataString)
            ? jsonDataString
            : formatToValidJSON(jsonDataString);


          try {
            const jsonData = JSON.parse(validJsonString); // 解析完整 JSON 数据
            const currentAnswer = jsonData.data?.answer || "";

            console.log(currentAnswer);

            // 去重逻辑
            let actualAnswer = currentAnswer;

            if (currentAnswer.startsWith(allAnswer)) {
              // 如果当前回答以上一次回答开头，去掉重复部分
              actualAnswer = currentAnswer.slice(allAnswer.length);
            } else if (allAnswer.startsWith(currentAnswer)) {
              // 上一次回答以当前回答开头，去掉多余的部分
              actualAnswer = "";
            }

            // 更新最终的回答
            allAnswer += actualAnswer;

            docs = jsonData.data?.prompt || docs;

            // 实时更新助手消息内容
            updateMessagesCallback((prevMessages) => {
              const nonLoadingMessages = prevMessages.filter((msg) => msg.sender !== "loading");
              return [
                ...nonLoadingMessages,
                { sender: "user", text },
                { sender: "assistant", text: allAnswer, docs },
              ];
            });

            scrollToBottom();
          } catch (error) {
            console.log("JSON parsing error");
          }
        }
      }
    }

    setIsProcessing(false);
    setIsPaused(false);

    // 计算并记录 token 生成速度
    const endTime = performance.now();
    const elapsedTime = (endTime - startTime) / 1000;
    const tokenGenerationSpeed = tokenCount / elapsedTime;

    await putSpeed.mutateAsync({
      knowledgeBaseName,
      conversationCreateTime: new Date(),
      tokenGenerationSpeed,
    });

    await putQuestion.mutateAsync({
      answer: allAnswer,
      question: text,
      knowledgeBaseName,
    });
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);

    await putNoAnswer.mutateAsync({
      question: text,
      knowledgeBaseName,
    });

    if (errorMessage === "AbortError") {
      console.log("Request was aborted");
    } else {
      updateMessagesCallback((prevMessages) => [
        ...prevMessages.filter((msg) => msg.sender !== "loading"),
        { sender: "user", text },
        { sender: "assistant", text: "抱歉，出现了一些错误，请稍后再试。", error: true },
      ]);
      console.error("Error:", error);
    }
    setIsLoading(false);
    setIsProcessing(false);
    setIsPaused(false);
  }
};
