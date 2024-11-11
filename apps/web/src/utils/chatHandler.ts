import { Message } from "src/models/message";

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
  let tokenCount = 0;

  try {
    const response = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        conversation_id: "2757b4ca9cd811efb8173473791730cd",
        api_key:
          knowledgeBaseName === "知识库CUZZ"
            ? "ragflow-BiMzk3N2UyN2VlMjExZWY4MDI5MzQ3Mz"
            : "ragflow-I5MzYxNDg4OWNkMTExZWZiMGI1MzQ3Mz",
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
    let lastAnswer = ""; // 记录上一个 answer 用于对比和去重

    setIsLoading(false);

    // 逐行读取数据流
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      const chunk = decoder.decode(value, { stream: true });
      tokenCount += chunk.split(" ").length;
      buffer += chunk;

      const lines = buffer.split("\n");
      buffer = lines.pop() || ""; // 保留未完成的行

      for (const line of lines) {
        if (line.startsWith("data:")) {
          const jsonDataString = line.slice(5).trim();

          try {
            const jsonData = JSON.parse(jsonDataString);

            const currentAnswer = jsonData.data?.answer || "";

            // 去重逻辑：只追加非重复部分
            let actualAnswer = currentAnswer;
            if (currentAnswer.startsWith(lastAnswer)) {
              actualAnswer = currentAnswer.slice(lastAnswer.length);
            }

            allAnswer += actualAnswer;
            lastAnswer = currentAnswer;
            docs = jsonData.data?.prompt || docs;

            // 实时更新助手消息内容
            updateMessagesCallback((prevMessages) => {
              // 移除最后一个 loading 消息并替换为当前答案
              const nonLoadingMessages = prevMessages.filter(
                (msg) => msg.sender !== "loading",
              );
              return [
                ...nonLoadingMessages,
                { sender: "user", text },
                { sender: "assistant", text: allAnswer, docs },
              ];
            });

            scrollToBottom();
          } catch (error) {
            console.log("JSON parsing error:", error);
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
