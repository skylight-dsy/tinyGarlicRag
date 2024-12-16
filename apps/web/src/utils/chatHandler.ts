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

    if (response.body === null) {
      updateMessagesCallback((prevMessages) => [
        ...prevMessages,
        { sender: "user", text },
        { sender: "loading", text: "似乎是您的参数设置或是知识库文档尚未解析成功，请检查知识库是否有解析成功的文档或者重新设置对话参数！" },
      ]);
      return;
    }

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

            if (!jsonData.data?.answer) break;

            const currentAnswer = jsonData.data?.answer || "";

            allAnswer = currentAnswer;

            updateMessagesCallback((prevMessages) => {
              const nonLoadingMessages = prevMessages.filter((msg) => msg.sender !== "loading");
              return [
                ...nonLoadingMessages,
                { sender: "user", text },
                { sender: "assistant", text: allAnswer, docs:undefined },
              ];
            });

            scrollToBottom();
          } catch (error) {
            console.log("JSON parsing error");
          }
        }
      }
    }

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

    await putQuestion.mutateAsync({
      answer: allAnswer,
      question: text,
      knowledgeBaseName,
    });

  } catch (error) {

    await putNoAnswer.mutateAsync({
      question: text,
      knowledgeBaseName,
    });

    setIsLoading(false);
    setIsProcessing(false);
    setIsPaused(false);
  }
};
