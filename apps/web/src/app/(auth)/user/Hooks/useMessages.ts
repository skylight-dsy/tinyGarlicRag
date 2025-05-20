import { useEffect,useState } from "react";
import { Message } from "src/models/message";
import { trpc } from "src/server/trpc/api";

export function useMessages(selectedConversationId: string | null) {
  const [messages, setMessages] = useState<Map<string, Message[]>>(new Map());

  // 拉取消息
  const { data: conversationMessages } = trpc.knowledge.getUserConversation.useQuery(
    { conversationId: selectedConversationId ?? "" },
    { enabled: !!selectedConversationId },
  );

  useEffect(() => {
    if (conversationMessages?.data && selectedConversationId) {
      const formattedMessages: Message[] = conversationMessages.data.flatMap(
        (conv) => [
          { sender: "user", text: conv.question, isEnd: true, isEditing: false, fileNames: conv.fileNames ?? []},
          { id: conv.id, sender: "assistant", text: conv.answer, isEnd: true, think: conv.think ?? "",
            thinkTime: conv.thinkTime ?? undefined,
            feedbackGiven: conv.disliked !== null && conv.disliked !== undefined,
            disliked: conv.disliked ?? undefined, docs: conv.docs?.map((doc) =>
              ({ ...doc, kb_name: doc.kb_name ?? undefined })) },
        ],
      );
      setMessages((prev) => {
        const updated = new Map(prev);
        updated.set(selectedConversationId, formattedMessages);
        return updated;
      });
    }
  }, [conversationMessages, selectedConversationId]);

  return {
    messages,
    setMessages,
  };
}
