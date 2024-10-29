import { Message } from "src/models/message";

export const handleSend = async (
  text: string,
  isProcessing: boolean,
  setIsLoading: (isLoading: boolean) => void,
  setIsProcessing: (isProcessing: boolean) => void,
  setInputValue: (value: string) => void,
  isPausedRef: React.MutableRefObject<boolean>,
  setMessages: (callback: (prevMessages: Message[]) => Message[]) => void,
  messages: Message[],
  setIsFaqVisible: (isVisible: boolean) => void,
  abortControllerRef: React.MutableRefObject<AbortController | null>,
  scrollToBottom: () => void,
  setIsPaused: (isPaused: boolean) => void,
  knowledgeBaseName: string,
  putQuestion: any,
) => {
  if (!text.trim() || isProcessing) {
    return;
  }

  isPausedRef.current = false;
  setIsLoading(true);
  setIsProcessing(true);
  setInputValue("");

  const newMessages: Message[] = [...messages, { sender: "user", text }];
  setMessages((prevMessages) => [...newMessages, { sender: "loading", text: "小蒜思考中..." }]);

  setIsFaqVisible(false);

  const url = "/api/sendQuery";
  abortControllerRef.current = new AbortController();

  try {
    const response = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        conversation_id: "22323d647eef11ef95053473791730cd",
        api_key: "ragflow-BiMzk3N2UyN2VlMjExZWY4MDI5MzQ3Mz",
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
    let lastAnswer = ""; // 上一个 chunk 的 answer，用于对比和拼接

    setIsLoading(false);

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      let boundary = buffer.indexOf("\n");

      // 逐行解析流数据
      while (boundary !== -1) {
        const line = buffer.slice(0, boundary).trim();
        buffer = buffer.slice(boundary + 1);
        boundary = buffer.indexOf("\n");

        try {
          // 去掉 'data: ' 前缀再解析 JSON
          const jsonData = JSON.parse(line);

          // 提取 answer
          const currentAnswer = jsonData.data?.answer || "";

          // 根据 lastAnswer 确定实际追加的内容，避免重复
          let actualAnswer = currentAnswer;
          if (currentAnswer.startsWith(lastAnswer)) {
            actualAnswer = currentAnswer.slice(lastAnswer.length); // 去掉重复部分
          }

          allAnswer += actualAnswer;
          lastAnswer = currentAnswer; // 更新 lastAnswer 以便下一次对比

          // 如果有 docs 信息，保存它
          docs = jsonData.data?.prompt || docs;

          // 更新消息内容
          if (!isPausedRef.current) {
            const formattedAnswer = allAnswer.replace(/(\*\*[^：]+：\*\*)(?!\s)/g, "$1 ");
            setMessages((prevMessages) => {
              const lastMessageIndex = prevMessages.length - 1;
              return [
                ...prevMessages.slice(0, lastMessageIndex),
                { sender: "assistant", text: formattedAnswer, docs },
              ];
            });
            scrollToBottom();
          }
        } catch (error) {
          console.log(error);
        }
      }
    }

    setIsProcessing(false);
    setIsPaused(false);

    putQuestion.mutateAsync({
      answer: allAnswer,
      question: text,
      knowledgeBaseName,
    });
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);

    if (errorMessage === "AbortError") {
      console.log("Request was aborted");
    } else {
      setMessages((prevMessages) => [
        ...prevMessages.filter((msg) => msg.sender !== "loading"),
        { sender: "assistant", text: "抱歉，出现了一些错误，请稍后再试。", error: true },
      ]);
      console.error("Error:", error);
    }
    setIsLoading(false);
    setIsProcessing(false);
    setIsPaused(false);
  }
};
