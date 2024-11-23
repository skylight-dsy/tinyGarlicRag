import { Message } from "src/models/message";
import { formatToValidJSON,isValidJSON } from "src/utils/jsonUtils";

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
) => {
  if (!text.trim() || isProcessing) {
    return;
  }

  updateMessagesCallback((prevMessages) => [
    ...prevMessages,
    { sender: "user", text },
    { sender: "loading", text: "小蒜思考中..." },
  ]);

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
        api_key: apiKey,
        messages: [{ role: "user", content: text }],
        history:history,
      }),
      signal: abortControllerRef.current.signal,
    });

    if (response.body === null) return;

    const reader = response.body.getReader();
    const decoder = new TextDecoder("utf-8");
    let allAnswer = "";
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
            const currentAnswer = jsonData.data?.answer || "";

            let actualAnswer = currentAnswer;

            if (currentAnswer.startsWith(allAnswer)) {
              actualAnswer = currentAnswer.slice(allAnswer.length);
            } else if (allAnswer.startsWith(currentAnswer)) {
              actualAnswer = "";
            }

            allAnswer += actualAnswer;

            // 调用后端函数获取最后的引用数据
            const docsResponse = await fetch(`/api/getLastReference?conversationId=${conversationId}`, {
              method: "GET",
            });

            if (!docsResponse.ok) {
              throw new Error(`Failed to fetch references: ${docsResponse.statusText}`);
            }

            const docsData = await docsResponse.json();

            updateMessagesCallback((prevMessages) => {
              const nonLoadingMessages = prevMessages.filter((msg) => msg.sender !== "loading");
              return [
                ...nonLoadingMessages,
                { sender: "user", text },
                { sender: "assistant", text: allAnswer, docs:docsData },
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

    const endTime = performance.now();
    const elapsedTime = (endTime - startTime) / 1000;
    const tokenGenerationSpeed = tokenCount / elapsedTime / 3;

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
