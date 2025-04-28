import { CheckOutlined, CopyOutlined } from "@ant-design/icons";
import { message as antMessage } from "antd";
import { useCallback,useState } from "react";
import { Message } from "src/models/message";

export const useMessageActions = ({
  conversationsMessages,
  selectedConversationId,
  handleSendMessage,
}: {
  conversationsMessages: Map<string, Message[]>;
  selectedConversationId: string | null;
  handleSendMessage: (text: string, tem: number, conversationId: string | null) => void;
}) => {
  const [copyIcons, setCopyIcons] = useState<Record<number, React.ReactNode>>({});

  // 处理重发消息逻辑
  const handleRetry = useCallback(
    (message: Message, index: number) => {
      if (!selectedConversationId) {
        antMessage.warning("未选择会话，无法重发消息");
        return;
      }

      // 找到与当前助手消息对应的用户消息
      const correspondingUserMessage =
        conversationsMessages.get(selectedConversationId)?.[index - 1];

      // 确保找到的消息是用户发送的
      if (correspondingUserMessage && correspondingUserMessage.sender === "user") {
        handleSendMessage(correspondingUserMessage.text, 0.1, selectedConversationId); // 重新发送用户消息
      } else {
        antMessage.warning("未找到对应的用户消息，无法重发");
      }
    },
    [conversationsMessages, selectedConversationId, handleSendMessage],
  );

  // 处理代码复制逻辑
  const handleCopyCode = useCallback(
    async (code: string, index: number | undefined = undefined) => {
      try {
        const cleanedCode = code.replace(/^\s*\n+/g, "");
        if (navigator.clipboard) {
          await navigator.clipboard.writeText(cleanedCode);
        } else {
          const textarea = document.createElement("textarea");
          textarea.value = cleanedCode;
          document.body.appendChild(textarea);
          textarea.select();
          document.execCommand("copy");
          document.body.removeChild(textarea);
        }
        antMessage.success("复制成功！");

        if (index === undefined) return;

        setCopyIcons((prev) => ({ ...prev, [index]: <CheckOutlined /> }));
        setTimeout(() => setCopyIcons((prev) => ({ ...prev, [index]: <CopyOutlined /> })), 3000);
      } catch (err) {
        antMessage.error("浏览器不支持复制功能，请使用 HTTPS 协议访问本网站！");
      }
    },
    [],
  );

  return { handleRetry, handleCopyCode, copyIcons };
};
