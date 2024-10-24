import { message } from "antd";
import { Message } from "src/models/message";
import { trpc } from "src/server/trpc/api";

export const handleSend = async (
  text: string,
  temperature: number | undefined = 0,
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

  // 发送新问题前，重置暂停状态
  isPausedRef.current = false;

  setIsLoading(true);
  setIsProcessing(true);

  // 清空输入框
  setInputValue("");

  // 检查文本中是否包含换行符
  const hasNewline = text.includes("\n");

  // 将换行符替换为 '\n' 并设置 get_multi_query 参数
  const processedText = hasNewline ? text.replace(/\n/g, "\\n") : text;
  const getMultiQuery = hasNewline ? true : false;

  // 将用户消息添加到消息列表中
  const newMessages: Message[] = [...messages, { sender: "user", text }];
  setMessages((prevMessages) => [...newMessages, { sender: "loading", text: "小蒜思考中..." }]);

  // 隐藏常见问题部分
  setIsFaqVisible(false);

  // 定义你的 API URL
  const url = "http://10.129.227.177:8523/query";
  abortControllerRef.current = new AbortController();

  try {
    // 向后端发送 POST 请求
    const response = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        query: processedText,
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

    // 读取流数据
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      // 解码流数据为字符串
      buffer += decoder.decode(value, { stream: true });

      try {
        // 处理转义字符并将其解析为 JSON 对象
        const jsonData = JSON.parse(JSON.parse(buffer));
        // 从响应中提取 answer 和 docs

        allAnswer += jsonData.answer || "";

        docs = jsonData.docs || docs;
        // 清空 buffer，表示数据已经成功解析
        buffer = "";
      } catch (error) {
        // 检查是否包含完整的 JSON 块
        let boundary = buffer.indexOf("\n"); // 使用换行符分隔
        while (boundary !== -1) {
          const jsonString = buffer.slice(0, boundary).trim(); // 获取完整的 JSON 块
          buffer = buffer.slice(boundary + 1); // 移除已处理的部分
          boundary = buffer.indexOf("\n");

          if (jsonString.length > 0) {
            try {
              const jsonData = JSON.parse(jsonString); // 解析 JSON 块
              allAnswer += jsonData.answer || ""; // 累积所有的 answer
              if (jsonData.docs) {
                docs = jsonData.docs; // 如果 docs 存在，保存它
              }
            } catch (error) {
              console.error("Error parsing JSON:", error);
            }
          }
        }
      }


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
    }

    setIsProcessing(false);
    setIsPaused(false);

    putQuestion.mutateAsync({
      answer:allAnswer,
      question:text,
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
