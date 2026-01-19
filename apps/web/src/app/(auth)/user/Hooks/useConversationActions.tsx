import { Input, message as antMessage, Modal } from "antd";
import { useRef } from "react";
import { trpc } from "src/server/trpc/api";// Ensure this is the correct path to your trpc instance
import { ChangeDialogSet } from "src/server/trpc/route/chat/changeDialogSet";
import { Conversation, KnowledgeBase } from "src/types/knowledgeBase";
import { CONVERSATION_SET } from "src/utils/constants";
import styled from "styled-components";

export const useConversationActions = ({
  selectedKnowledgeBase,
  knowledgeBases,
  setKnowledgeBases,
  setSelectedConversationId,
  setIsModalVisible,
  selectedConversationId,
  conversationsMessages,
  setDirectModelConversations, // 新增：用于更新直接与大模型的会话列表
  allConversationsRefetch,
  modelName,
}: {
  selectedKnowledgeBase: number | null;
  knowledgeBases: KnowledgeBase[];
  setKnowledgeBases: React.Dispatch<
    React.SetStateAction<
      KnowledgeBase[]
    >
  >;
  setSelectedConversationId: React.Dispatch<React.SetStateAction<string | null>>;
  setIsModalVisible: React.Dispatch<React.SetStateAction<boolean>>;
  selectedConversationId: string | null;
  conversationsMessages: Map<string, { text: string; sender: string }[]>;
  setDirectModelConversations: React.Dispatch<React.SetStateAction<Conversation[]>>; // 新增
  allConversationsRefetch: any;
  modelName: string;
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
  // 创建直接与大模型对话
  const createConversationWithModel = trpc.chat.createConversationWithModel.useMutation();
  // 清空所有直接与大模型的对话
  const clearAllDirectModelConversations = trpc.chat.clearAllDirectModelConversations.useMutation();
  // 清空所有与智能体相关（非大模型）的对话
  const clearAllAgentConversations = trpc.chat.clearAllAgentConversations.useMutation();
  // 更改对话模型
  const changeConversationModel = trpc.chat.changeConversationModel.useMutation();
  // 智慧报告
  const createReport = trpc.chat.createReport.useMutation();
  // 创建智慧报告对话
  const createReportConversation = trpc.chat.createReportConversation.useMutation();
  // 生成章节
  const generateChapterContent = trpc.chat.generateChapterContent.useMutation();

  // 新建直接与大模型的对话
  const handleNewDirectModelConversation = async (
    text: string,
  ): Promise<{ conversationId: string; apiKey: string } | null> => {
    try {
      const conversationTitle = text.slice(0, 10); // 消息的前 10 个字符作为会话标题
      const response = await createConversationWithModel.mutateAsync({
        conversationName: conversationTitle,
        llmId: modelName,
      });

      if (response.status === "success") {
        // 更新直接与大模型对话的会话列表
        setDirectModelConversations((prev) => [
          {
            id: response.conversationId,
            name: conversationTitle,
            apiKey: response.token,
            dialogID: response.dialogID,
            isDirectModelConversation: response.isDirectModelConversation,
            llmId: response.llmId,
            createTime: response.createTime,
            updateTime: response.createTime,
            isFavorite: false,
          },
          ...prev,
        ]);

        setSelectedConversationId(response.conversationId);

        return {
          conversationId: response.conversationId,
          apiKey: response.token,
        };
      } else {
        antMessage.error("创建直接与大模型对话失败");
        return null;
      }
    } catch (error: any) {
      antMessage.error("创建直接与大模型对话时发生错误：" + error.message);
      return null;
    }
  };


  // 新建对话
  const handleNewConversation = async () => {
    try {
      if (selectedKnowledgeBase === null) {
        antMessage.error("您好像未选择智能体");
        return;
      }

      const response = await createConversation.mutateAsync({
        ...CONVERSATION_SET, // 确保你在主组件中定义了这个常量
        llm_id: modelName,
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
                  {
                    id: response.conversationId,
                    name: "新的对话",
                    apiKey: response.token,
                    dialogID: response.dialogID,
                    isDirectModelConversation: response.isDirectModelConversation,
                    llmId: response.llmId,
                    createTime: response.createTime,
                    updateTime: response.createTime,
                    isFavorite: false,
                  },
                  ...kb.conversations,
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
  const handleDeleteConversation = (conversationId: string | string[], callback?: () => void) => {
    const conversationIds = Array.isArray(conversationId) ? conversationId : [conversationId];
    Modal.confirm({
      title: <ModalTitle>删除</ModalTitle>,
      icon: null,
      style: { top: "25%" },
      content:
        <div
          style={{
            paddingBottom: 10,
            fontSize: 15,
          }}
        >
          确定要删除选中的 {conversationIds.length} 条聊天记录吗？
        </div>,
      okText: "删除",
      cancelText: "取消",
      onOk: async () => {
        try {
          const promises = conversationIds.map((conversationId) => deleteConversation.mutateAsync({ conversationId }));
          await Promise.all(promises);

          antMessage.success("对话已删除");

          // 更新知识库中的对话列表
          setKnowledgeBases((prev) =>
            prev.map((kb) => ({
              ...kb,
              conversations: kb.conversations.filter((conv) => conv.id !== conversationId),
            })),
          );

          // 更新直接与大模型对话的列表
          setDirectModelConversations((prev) =>
            prev.filter((conv) => conv.id !== conversationId),
          );

          // 如果当前选中的对话被删除，则重置选中状态
          setSelectedConversationId((prev) => (prev === conversationId ? null : prev));

          // 重新获取对话数据
          allConversationsRefetch();

          if (callback) {
            callback();
          }
        } catch (error: any) {
          antMessage.error(`删除操作发生错误：${error.message || error}`);
        }
      },
    });
  };


  // 重命名对话
  const handleRenameConversation = (conversationId: string, name: string) => {
    Modal.confirm({
      title: <ModalTitle>重命名对话</ModalTitle>,
      icon: null,
      style: { top: "25%" },
      content: (
        <Input
          showCount
          maxLength={100}
          defaultValue={name}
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

            // 更新知识库中的对话列表
            setKnowledgeBases((prev) =>
              prev.map((kb) => ({
                ...kb,
                conversations: kb.conversations.map((conv) =>
                  conv.id === conversationId ? { ...conv, name: newName } : conv,
                ),
              })),
            );

            // 更新直接与大模型对话的列表
            setDirectModelConversations((prev) =>
              prev.map((conv) =>
                conv.id === conversationId ? { ...conv, name: newName } : conv,
              ),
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
      .flatMap((kb) => kb.conversations)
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
        conversationName:
          knowledgeBases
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

  // 清空所有大模型对话
  const handleClearAllDirectModelConversations = () => {
    Modal.confirm({
      title: "确认清空所有大模型对话？",
      content: "此操作将删除所有与大模型的对话，无法恢复，是否确认？",
      okText: "确认清空",
      cancelText: "取消",
      onOk: async () => {
        try {
          const response = await clearAllDirectModelConversations.mutateAsync();
          if (response.status === "success") {
            antMessage.success("已清空所有大模型对话");
            // 清空本地大模型对话列表
            setDirectModelConversations([]);
            setSelectedConversationId(null);
          } else {
            antMessage.error("清空失败，请稍后再试");
          }
        } catch (error: any) {
          antMessage.error(`清空操作发生错误：${error.message || error}`);
        }
      },
    });
  };

  const handleClearAllAgentConversations = () => {
    Modal.confirm({
      title: "确认清空所有智能体对话？",
      content: "此操作将删除所有与智能体的对话，无法恢复，是否确认？",
      okText: "确认清空",
      cancelText: "取消",
      onOk: async () => {
        try {
          const response = await clearAllAgentConversations.mutateAsync();
          if (response.status === "success") {
            antMessage.success("已清空所有智能体对话");
            // 清空本地智能体对话列表
            setKnowledgeBases((prev) =>
              prev.map((kb) => ({
                ...kb,
                conversations: [],
              })),
            );
            setSelectedConversationId(null);
          } else {
            antMessage.error("清空失败，请稍后再试");
          }
        } catch (error: any) {
          antMessage.error(`清空操作发生错误：${error.message || error}`);
        }
      },
    });
  };

  const deleteUserConversationsInKnowledgeBase = trpc.chat.deleteUserConversationsInKnowledgeBase.useMutation();
  const handleDeleteUserConversationsInKnowledgeBase = (knowledgeBaseId: number | number[], callback?: () => void) => {
    const knowledgeBaseIds = Array.isArray(knowledgeBaseId) ? knowledgeBaseId : [knowledgeBaseId];
    Modal.confirm({
      title: `确认删除 ${knowledgeBaseIds.length} 个智能体下的所有对话？`,
      content: "此操作不可恢复，将删除该用户在此智能体下的所有对话记录，是否继续？",
      okText: "确认删除",
      cancelText: "取消",
      okType: "danger",
      onOk: async () => {
        try {
          const promises = knowledgeBaseIds.map((knowledgeBaseId) =>
            deleteUserConversationsInKnowledgeBase.mutateAsync({ knowledgeBaseId }));
          await Promise.all(promises);
          antMessage.success("对话已全部删除");
          setKnowledgeBases((prev) =>
            prev.map((kb) =>
              kb.id === knowledgeBaseId
                ? {
                  ...kb,
                  conversations: [],
                }
                : kb,
            ),
          );

          if (callback) {
            callback();
          }
        } catch (error: any) {
          antMessage.error(`删除操作发生错误：${error.message || error}`);
        }
      },
    });
  };

  const handleChangeConversationModel = async ({
    modelName,
    conversationId,
  }: {
    modelName: string;
    conversationId: string;
  }) => {
    try {
      const response = await changeConversationModel.mutateAsync({
        conversationId,
        modelName,
      });
      if (response.status === "success") {
        setKnowledgeBases((prev) =>
          prev.map((kb) => ({
            ...kb,
            conversations: kb.conversations.map((conv) =>
              conv.id === conversationId ? { ...conv, llmId: modelName } : conv,
            ),
          })),
        );
        setDirectModelConversations?.((prev) =>
          prev.map((conv) =>
            conv.id === conversationId ? { ...conv, llmId: modelName } : conv,
          ),
        );
      } else {
        antMessage.error(response.message || "对话模型更改失败");
      }
    } catch (error: any) {
      antMessage.error("更改对话模型失败: " + (error.message || error));
    }
  };

  const handleCreateReport = async ({
    query,
    domain,
    llmId,
    conversationId,
  }: {
    query: string;
    domain?: string;
    llmId?: string;
    conversationId: string;
  }) => {

    try {
      const res = await createReport.mutateAsync({
        query,
        ...(domain ? { domain } : {}),
        ...(llmId ? { llmId } : {}),
        conversationId: conversationId,
      });
      return res;
    } catch (error: any) {
      antMessage.error("报告接口调用失败: " + (error.message || error));
    }
  };

  const handleNewReportConversation = async (conversationName?: string, llmId?: string) => {
    try {
      const response = await createReportConversation.mutateAsync({
        conversationName: conversationName || "智慧报告对话",
        llmId: llmId || modelName,
      });
      if (response.status === "success") {
        antMessage.success("智慧报告会话创建成功");

        // 1. 选中新会话
        setSelectedConversationId(response.conversationId);

        // 2. 同步到 knowledgeBases 的 conversations
        setKnowledgeBases((prev) =>
          prev.map((kb) =>
            kb.name === "智慧报告"
              ? {
                ...kb,
                conversations: [
                  {
                    id: response.conversationId,
                    name:  "智慧报告对话",
                    apiKey: response.token,
                    dialogID: response.dialogID,
                    isDirectModelConversation: false,
                    llmId: response.llmId,
                    createTime: response.createTime,
                    updateTime: response.createTime,
                    isFavorite: false,
                  },
                  ...(kb.conversations || []),
                ],
              }
              : kb,
          ),
        );

      } else {
        antMessage.error("智慧报告会话创建失败");
      }
      return response;
    } catch (error: any) {
      antMessage.error("智慧报告会话创建失败：" + (error.message || error));
      return null;
    }
  };


  const handleGenerateChapterContent = async ({
    parentDialogId,
    promptContent,
    knowledgeBaseIdList,
    existingReportContent,
  }: {
    parentDialogId: string;
    promptContent: {
      paperTitle: string;
      chapterTitle: string;
      sections: {
        title: string;
        content: string;
        wordCount?: string;
      }[];
    };
    existingReportContent: string;
    knowledgeBaseIdList: string[];
  }) => {
    try {
      const res = await generateChapterContent.mutateAsync({
        parentDialogId,
        promptContent,
        knowledgeBaseIdList,
        existingReportContent,
      });
      return res;
    } catch (error: any) {
      antMessage.error("生成章节内容失败: " + (error.message || error));
      return null;
    }
  };

  return {
    handleNewConversation,
    handleNewDirectModelConversation, // 新增：创建直接与大模型对话的函数
    handleDeleteConversation,
    handleRenameConversation,
    handleChangeConversationSet,
    handleSaveQA,
    handleClearAllDirectModelConversations,
    handleClearAllAgentConversations,
    handleDeleteUserConversationsInKnowledgeBase,
    handleChangeConversationModel,
    handleCreateReport,
    handleNewReportConversation,
    handleGenerateChapterContent,
  };
};

const ModalTitle = styled.h3`
  padding-bottom: 10px;
  margin-bottom: 18px;
  border-bottom: 1px solid #f0f0f0;
`;
