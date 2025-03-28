import { Input, message as antMessage, Modal } from "antd";
import { useRef } from "react";
import { trpc } from "src/server/trpc/api";// Ensure this is the correct path to your trpc instance
import { ChangeDialogSet } from "src/server/trpc/route/chat/changeDialogSet";
import { KnowledgeBase } from "src/types/knowledgeBase";
import { CONVERSATION_SET } from "src/utils/constants";

export const useConversationActions = ({
  selectedKnowledgeBase,
  knowledgeBases,
  setKnowledgeBases,
  setSelectedConversationId,
  setIsModalVisible,
  deleteMessagesFromDB,
  selectedConversationId,
  // saveQA,
  conversationsMessages,
}: {
  selectedKnowledgeBase: number | null;
  knowledgeBases: KnowledgeBase[],
  setKnowledgeBases: React.Dispatch<
    React.SetStateAction<
      {
        id: number;
        name: string;
        conversations: { id: string; name: string; apiKey: string; dialogID: string | undefined }[];
      }[]
    >
  >;
  setSelectedConversationId: React.Dispatch<React.SetStateAction<string | null>>;
  setIsModalVisible: React.Dispatch<React.SetStateAction<boolean>>;
  deleteMessagesFromDB: (conversationId: string) => Promise<void>;
  selectedConversationId: string | null
  conversationsMessages: Map<string, { text: string; sender: string }[]>;
}) => {
  const renameRef = useRef<string>("");
  // 新建对话
  const createConversation = trpc.chat.createConversation.useMutation();
  // 删除对话
  const deleteConversation = trpc.chat.deleteConversation.useMutation();
  // 重命名对话
  const renameConversation = trpc.chat.renameConversation.useMutation();
  // 改变对话参数
  const changeConversationSet = trpc.chat.changeDialogSet.useMutation();
  // 提交答案
  const saveQA = trpc.docs.submitAnswerMethod.useMutation();
  // 新建对话
  const handleNewConversation = async () => {
    try {
      if (selectedKnowledgeBase === null) {
        antMessage.error("您好像未选择智能体");
        return;
      }

      const response = await createConversation.mutateAsync({
        ...CONVERSATION_SET, // 确保你在主组件中定义了这个常量
        knowledgeBaseId: selectedKnowledgeBase,
      });

      if (response.status === "success") {
        antMessage.success("对话创建成功");

        setKnowledgeBases((prev) =>
          prev.map((kb) =>
            kb.id === selectedKnowledgeBase
              ? {
                ...kb,
                conversations: [
                  ...kb.conversations,
                  {
                    id: response.conversationId,
                    name: "新的对话",
                    apiKey: response.token,
                    dialogID: response.dialogID,
                  },
                ],
              }
              : kb,
          ),
        );

        setSelectedConversationId(response.conversationId);
      } else {
        antMessage.error("创建对话失败");
      }
    } catch (error: any) {
      antMessage.error("创建对话失败：" + error.message);
    }
  };

  // 删除对话
  const handleDeleteConversation = (conversationId: string) => {
    Modal.confirm({
      title: "确认删除对话",
      content: "您确定要删除此对话吗？该操作不可恢复。",
      okText: "删除",
      cancelText: "取消",
      onOk: async () => {
        try {
          await deleteMessagesFromDB(conversationId);

          const response = await deleteConversation.mutateAsync({ conversationId });

          if (response.status === "success") {
            antMessage.success("对话已删除");

            setKnowledgeBases((prev) =>
              prev.map((kb) => ({
                ...kb,
                conversations: kb.conversations.filter((conv) => conv.id !== conversationId),
              })),
            );

            setSelectedConversationId((prev) =>
              prev === conversationId ? null : prev,
            );
          } else {
            antMessage.error("删除失败，请稍后再试");
          }
        } catch (error: any) {
          antMessage.error(`删除操作发生错误：${error.message || error}`);
        }
      },
    });
  };

  // 重命名对话
  const handleRenameConversation = (conversationId: string) => {
    Modal.confirm({
      title: "重命名对话",
      content: (
        <Input
          onChange={(e) => {
            renameRef.current = e.target.value;
          }}
          placeholder="请输入新的对话名称"
        />
      ),
      okText: "确定",
      cancelText: "取消",
      onOk: async () => {
        const newName = renameRef.current.trim();
        if (!newName) {
          antMessage.error("对话名称不能为空");
          return;
        }

        try {
          const response = await renameConversation.mutateAsync({
            conversationId,
            newName,
          });

          if (response.status === "success") {
            antMessage.success("对话名称修改成功");

            setKnowledgeBases((prev) =>
              prev.map((kb) => ({
                ...kb,
                conversations: kb.conversations.map((conv) =>
                  conv.id === conversationId ? { ...conv, name: newName } : conv,
                ),
              })),
            );
          } else {
            antMessage.error("重命名失败，请稍后再试");
          }
        } catch (error) {
          antMessage.error("重命名时发生错误，请稍后再试");
        }
      },
    });
  };

  // 修改对话参数
  const handleChangeConversationSet = async (dialogSet: ChangeDialogSet) => {
    const dialogId = knowledgeBases
      .flatMap((kb) => kb.conversations) // 正确：对 knowledgeBases 调用 flatMap
      .find((conversation) => conversation.id === selectedConversationId)?.dialogID;



    if (!dialogId) {
      antMessage.error("此对话创建时早于数据库更新，不支持此方法!");
      return;
    }

    if (!selectedKnowledgeBase) {
      antMessage.error("未选择智能体!");
      return;
    }

    try {
      await changeConversationSet.mutateAsync({
        ...dialogSet,
        dialogId: dialogId,
        knowledgeBaseId: selectedKnowledgeBase,
        conversationName: knowledgeBases
          .flatMap((kb) => kb.conversations)
          .find((conversation) => conversation.id === selectedConversationId)?.name || "Default Name",
      });
      antMessage.success("对话参数已成功更新！");
      setIsModalVisible(false);
    } catch (error: any) {
      antMessage.error("更新对话参数失败: " + (error.message || error));
    }
  };

  // 保存问答
  const handleSaveQA = async (message: { text: string }, messageIndex: number) => {
    const question =
        conversationsMessages.get(selectedConversationId || "")?.[messageIndex - 1]?.text || "";
    const answer = message.text || "";

    try {
      await saveQA.mutateAsync({
        answer,
        question,
        kbName: knowledgeBases.find((kb) => kb.id === selectedKnowledgeBase)?.name ?? "",
      });
      antMessage.success("答案已成功添加到智能体！");
    } catch (error: any) {
      antMessage.error("添加答案失败: " + error.message || error);
    }
  };


  return {
    handleNewConversation,
    handleDeleteConversation,
    handleRenameConversation,
    handleChangeConversationSet,
    handleSaveQA,
  };
};
