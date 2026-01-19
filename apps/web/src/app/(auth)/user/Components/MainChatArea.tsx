import { message as antMessage } from "antd";
import React, { useEffect, useRef, useState } from "react";
import MessageListContainer from "src/app/(auth)/user/Components/MessageList/MessageListContainer";
import FaqSection from "src/app/(auth)/user/Components/QuestionSection";
import TextAreaWithButton from "src/app/(auth)/user/Components/TextAreaWithButton/index";
import { handleGenerateFullReport } from "src/app/(auth)/user/Hooks/handleGenerateFullReport";
import { handleGenerateReportClick } from "src/app/(auth)/user/Hooks/handleGenerateReportClick";
import { Message } from "src/models/message";
import { trpc } from "src/server/trpc/api";
import { SanitizedKnowledgeBase } from "src/server/trpc/route/user/getRecommendKnowledge";
import { Conversation, KnowledgeBase } from "src/types/knowledgeBase";
import { categories } from "src/utils/chat/categories";
import { handleDislike, handleLike } from "src/utils/chat/feedBackHandler";
import { getMessages } from "src/utils/chat/findChat";
import styled from "styled-components";

import KnowledgeBaseList from "./KnowledgeRecommendList";
import ReportTypeButtons from "./ReportTypeButtons/index";
import { TemplatePart } from "./TextAreaWithButton/components/RichEditableInput";

type HandleFeedbackType = (query: string, answer: string, feedback: number) => void;

export interface UIProps {
  titleColor: string;
  fontColor: string;
  textColor: string;
  iconColor: string;
  buttonColor: string;
  showReport: boolean;
}

export interface StateProps {
  isFaqVisible: boolean;
  isKnowledgeSearch: boolean;
  isConversationSidebarVisible: boolean;
  isPaused: boolean;
  isProcessing: boolean;
  isLoading: boolean;
  isLoadingRecommend: boolean;
  isSidebarCollapsed: boolean;
  isSettingDisPlay: boolean;
  selectedKnowledgeBase: number | null;
  selectedConversationId: string | null;
  recommendedKnowledgeBases: SanitizedKnowledgeBase[] | null;
  activeKnowledgeBase: KnowledgeBase | null;
  recommendedText: string | null;
  inputValue: string;
  uploadedFiles: any[];
  messages: Map<string, Message[]>;
  directModelConversations: Conversation[];
  modelName: string;
  fullReportContent: string;
  fullReportVisible: boolean;
  canGenerateReport: boolean;
}

export interface Callbacks {
  handleViewDetails: (id: number) => void;
  handleSendEdited: (text: string) => void;
  handleEdit: (index: number, isEditing: boolean) => void;
  handleCopyCode: (code: string, index?: number | undefined) => void;
  handleRetry: (message: Message, index: number) => void;
  handleSaveQA: (message: { text: string }, messageIndex: number) => Promise<void>;
  handleSendMessage: (text: string, temp: number, conversationId: string | null) => void;
  handlePauseResume: () => void;
  handleNewConversation: () => void;
  handleSetUploadResult: (text: string, index: number) => void;
  handleDeleteFile: (index: number) => void;
  handleChangeConversationModel: (params: {
    modelName: string;
    conversationId: string;
  }) => Promise<void>;
  handleGenerateChapterContent: (params: {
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
  }) => Promise<{ title: string; content: string }[] | null>;
  togglePanel: (key: string) => void;
  setRecommendedKnowledgeBases: React.Dispatch<
    React.SetStateAction<SanitizedKnowledgeBase[] | null>
  >;
  setSelectedConversationId: React.Dispatch<React.SetStateAction<string | null>>;
  setSelectedKnowledgeBase: React.Dispatch<React.SetStateAction<number | null>>;
  setIsKnowledgeSearch: (isSearch: boolean) => void;
  setInputValue: React.Dispatch<React.SetStateAction<string>>;
  setHoveredCodeBlock: (index: number | null) => void;
  setUploadedFiles: React.Dispatch<React.SetStateAction<any[]>>;
  setMessages: React.Dispatch<React.SetStateAction<Map<string, Message[]>>>;
  setModelName: React.Dispatch<React.SetStateAction<string>>;
  setFullReportContent: React.Dispatch<React.SetStateAction<string>>;
  setFullReportVisible: React.Dispatch<React.SetStateAction<boolean>>;
  setCanGenerateReport: React.Dispatch<React.SetStateAction<boolean>>;
}

export interface MainChatAreaProps {
  ui: UIProps;
  state: StateProps;
  callbacks: Callbacks;
  sidebarRef: React.RefObject<any>;
  messagesEndRef: React.RefObject<HTMLDivElement>;
  copyIcons: Record<number, React.ReactNode>;
  assName: string;
  expanded: string | null;
  username: string | null;
  knowledgeBases: KnowledgeBase[];
  updateMessages: (conversationId: string, newMessages: Message[]) => void;
  headerVisible: boolean;
}

const MainChatArea: React.FC<MainChatAreaProps> = ({
  ui,
  state,
  callbacks,
  sidebarRef,
  messagesEndRef,
  copyIcons,
  assName,
  expanded,
  username,
  knowledgeBases,
  updateMessages,
}) => {
  // 解构 props
  const {
    isFaqVisible,
    isConversationSidebarVisible,
    isPaused,
    isProcessing,
    isKnowledgeSearch,
    isLoading,
    isLoadingRecommend,
    isSidebarCollapsed,
    isSettingDisPlay,
    selectedKnowledgeBase,
    selectedConversationId,
    recommendedKnowledgeBases,
    activeKnowledgeBase,
    recommendedText,
    inputValue,
    uploadedFiles,
    messages,
    directModelConversations,
    modelName,
    fullReportContent,
    fullReportVisible,
    canGenerateReport,
  } = state;

  const { titleColor, fontColor, textColor, iconColor, buttonColor, showReport } = ui;

  const {
    handleViewDetails,
    handleSendEdited,
    handleEdit,
    handleCopyCode,
    handleRetry,
    handleSaveQA,
    handleSendMessage,
    handlePauseResume,
    handleNewConversation,
    handleSetUploadResult,
    handleDeleteFile,
    handleChangeConversationModel,
    handleGenerateChapterContent,
    togglePanel,
    setRecommendedKnowledgeBases,
    setSelectedConversationId,
    setSelectedKnowledgeBase,
    setIsKnowledgeSearch,
    setInputValue,
    setHoveredCodeBlock,
    setUploadedFiles,
    setMessages,
    setModelName,
    setFullReportContent,
    setFullReportVisible,
    setCanGenerateReport,
  } = callbacks;

  const putDislikeQuestion = trpc.knowledge.putDislikeQuestion.useMutation();
  const deleteDislikeQuestion = trpc.knowledge.deleteDislikeQuestion.useMutation();
  const sendFeedback = trpc.chat.sendFeedback.useMutation();
  const updateUserConversation = trpc.knowledge.updateUserConversation.useMutation();
  const saveEssay = trpc.chat.saveEssay.useMutation();
  const [fullReportLoading, setFullReportLoading] = useState(false);
  const [selectedKbIdMap, setSelectedKbIdMap] = useState<Record<number, Set<string>>>({});
  const fullReportTaskIdRef = useRef(0);
  const putQuestion = trpc.knowledge.saveUserConversation.useMutation();
  const [richTemplate, setRichTemplate] = useState<TemplatePart[] | undefined>(undefined);

  const handleFeedback: HandleFeedbackType = (query, answer, feedback) => {
    if (!selectedKnowledgeBase) {
      antMessage.success("反馈成功");
      return;
    }
    sendFeedback.mutate(
      {
        query,
        answer,
        feedback,
        username: username ?? "",
        knowledgeBaseID: selectedKnowledgeBase,
      },
      {
        onSuccess: () => antMessage.success("反馈成功"),
        onError: (error) => antMessage.error("反馈失败: " + (error as any)?.message || ""),
      },
    );
  };

  const handleKbChange = (chapterIdx: number, kbId: string, checked: boolean) => {
    setSelectedKbIdMap((prev) => {
      const prevSet: Set<string> = prev[chapterIdx] ? new Set(prev[chapterIdx]) : new Set<string>();
      if (checked) {
        prevSet.add(kbId);
      } else {
        prevSet.delete(kbId);
      }
      return { ...prev, [chapterIdx]: prevSet } as Record<number, Set<string>>;
    });
  };

  const updateMessageFeedback = async (text: string, feedbackGiven: boolean, disliked?: number) => {
    if (!selectedConversationId) {
      console.warn("未选中会话，无法更新反馈状态");
      return;
    }
    const currentMessages = getMessages(selectedConversationId, messages);
    const targetMessage = currentMessages.find((msg) => msg.text === text);

    if (!targetMessage) {
      antMessage.warning(" ");
      return;
    }

    await updateUserConversation.mutateAsync({
      id: targetMessage.id ?? 0,
      disliked: feedbackGiven ? disliked : undefined,
    });

    const updatedMessages = currentMessages.map((msg) =>
      msg.text === text ? { ...msg, feedbackGiven, disliked } : msg,
    );

    setMessages((prev) => {
      const updatedMap = new Map(prev);
      updatedMap.set(
        selectedConversationId,
        updatedMessages.map((msg) => ({
          ...msg,
          disliked: msg.disliked,
        })),
      );
      return updatedMap;
    });
  };

  useEffect(() => {
    if (fullReportVisible) {
      setCanGenerateReport(false);
    }
  }, [fullReportVisible]);

  const updateMessagesCallback = (cb: (prev: Message[]) => Message[]) => {
    setMessages((prevMap) => {
      const oldList = prevMap.get(selectedConversationId || "") || [];
      const newList = cb(oldList);
      const newMap = new Map(prevMap);
      newMap.set(selectedConversationId || "", newList);
      return newMap;
    });
  };

  return (
    <ChatContainer>
      {/* 智慧报告欢迎页面 - 使用 Flex 布局 */}
      {showReport && isFaqVisible && (
        <ReportWelcomeContainer
          isSidebarCollapsed={isSidebarCollapsed}
          isConversationSidebarVisible={isConversationSidebarVisible}
        >
          <ReportWelcomeContent>
            {/* 标题区域 */}
            <FaqWrapper>
              <FaqSection
                categories={categories}
                titleColor={titleColor}
                fontColor={fontColor}
                selectedKnowledgeBase={selectedKnowledgeBase}
                showReport={showReport}
              />
            </FaqWrapper>

            {/* 输入框 */}
            <InputWrapper>
              <TextAreaWithButton
                hasKnowledgeBase={knowledgeBases.length > 0}
                isKnowledgeSearch={isKnowledgeSearch}
                setIsKnowledgeSearch={setIsKnowledgeSearch}
                value={inputValue}
                onChange={(value) => setInputValue(value)}
                onPressEnter={() => handleSendMessage(inputValue, 0, selectedConversationId)}
                onButtonClick={() => handleSendMessage(inputValue, 0, selectedConversationId)}
                onPause={handlePauseResume}
                isLoading={isLoading}
                isProcessing={isProcessing}
                isSending={!isPaused && isProcessing}
                isPaused={isPaused}
                buttonColor={buttonColor}
                isSettingDisPlay={isSettingDisPlay}
                isLoadingRecommend={isLoadingRecommend}
                selectedKnowledgeBase={selectedKnowledgeBase}
                knowledgeBases={knowledgeBases}
                selectedConversationId={selectedConversationId}
                uploadedFiles={uploadedFiles}
                setUploadedFiles={setUploadedFiles}
                handleNewConversation={handleNewConversation}
                handleSetUploadResult={handleSetUploadResult}
                handleDeleteFile={handleDeleteFile}
                setModelName={setModelName}
                handleChangeConversationModel={handleChangeConversationModel}
                directModelConversations={directModelConversations}
                modelName={modelName}
                showReport={showReport}
                richTemplate={richTemplate}
              />
            </InputWrapper>

            {/* 报告类型按钮 */}
            <ReportTypeButtons
              onSelect={(prompt, template) => {
                setInputValue(prompt);
                setRichTemplate(template);
              }}
            />
          </ReportWelcomeContent>
        </ReportWelcomeContainer>
      )}

      {/* 非智慧报告欢迎页面的 FaqSection */}
      {isFaqVisible && !showReport && (
        <div
          style={{
            position: "absolute",
            top: "50%",
            left: isConversationSidebarVisible ? "calc(50% + 125px)" : "50%",
            transform: isConversationSidebarVisible
              ? "translate(-50%,-100%)"
              : "translate(-50%,-140%)",
          }}
        >
          <FaqSection
            categories={categories}
            titleColor={titleColor}
            fontColor={fontColor}
            selectedKnowledgeBase={selectedKnowledgeBase}
            showReport={showReport}
          />
        </div>
      )}

      {/* 消息列表区域 */}
      <div
        style={{
          marginLeft: isConversationSidebarVisible ? "250px" : "0px",
          height: fullReportVisible ? "97%" : "79%",
          overflow: "auto",
          display: showReport && isFaqVisible ? "none" : "block",
        }}
      >
        {!isFaqVisible && !showReport && (recommendedKnowledgeBases || isLoadingRecommend) ? (
          <KnowledgeBaseList
            data={recommendedKnowledgeBases || []}
            isLoading={isLoadingRecommend}
            onViewDetails={handleViewDetails}
            activeKnowledgeBase={activeKnowledgeBase}
            handleKnowledgeBaseClick={(id: number) => {
              sidebarRef.current?.handleKnowledgeBaseClick(id);
              setRecommendedKnowledgeBases(null);
              setSelectedConversationId(null);
            }}
            onConversationChange={(id) => {
              setSelectedKnowledgeBase(id);
              setRecommendedKnowledgeBases(null);
            }}
            setIsKnowledgeSearch={setIsKnowledgeSearch}
            recommendedText={recommendedText}
          />
        ) : (
          <MessageListContainer
            handleSendEdited={handleSendEdited}
            handleEdit={handleEdit}
            isSending={!isPaused && isProcessing}
            messagesEndRef={messagesEndRef}
            messages={getMessages(selectedConversationId, messages)}
            textColor={textColor}
            iconColor={iconColor}
            copyIcons={copyIcons}
            handleCopyCode={handleCopyCode}
            showReport={showReport}
            handleLike={(message, index) =>
              handleLike(
                message,
                handleFeedback,
                index,
                getMessages(selectedConversationId, messages),
                updateMessageFeedback,
                selectedKnowledgeBase ?? 0,
              )
            }
            handleDislike={(message, index) =>
              handleDislike(
                message,
                index,
                messages.get(selectedConversationId || "") || [],
                updateMessageFeedback,
                putDislikeQuestion,
                deleteDislikeQuestion,
                selectedKnowledgeBase ?? 0,
              )
            }
            setHoveredCodeBlock={setHoveredCodeBlock}
            assName={assName}
            handleRetry={handleRetry}
            togglePanel={togglePanel}
            expanded={expanded}
            userName={username}
            handleAddAnswer={handleSaveQA}
            fullReportContent={fullReportContent}
            fullReportLoading={fullReportLoading}
            fullReportVisible={fullReportVisible}
            onCloseReportContent={() => {
              setFullReportVisible(false);
              setCanGenerateReport(true);
            }}
            onKbChange={handleKbChange}
            setFullReportVisible={setFullReportVisible}
            setFullReportLoading={setFullReportLoading}
            setFullReportContent={setFullReportContent}
            updateMessages={updateMessages}
            selectedConversationId={selectedConversationId || ""}
          />
        )}
      </div>

      {/* 生成报告按钮 */}
      {showReport &&
      !(isProcessing && !isPaused) &&
      selectedConversationId &&
      canGenerateReport && (
        <div
          style={{
            width: "100%",
            display: "flex",
            justifyContent: "center",
            position: "fixed",
            left: "120px",
            bottom: "160px",
            marginBottom: "8px",
            zIndex: 20,
          }}
        >
          <button
            style={{
              borderRadius: 20,
              background: "#4A82EA",
              color: "#fff",
              fontWeight: 500,
              fontSize: 16,
              border: "none",
              padding: "8px 32px",
              boxShadow: "0 2px 8px rgba(74,130,234,0.08)",
              cursor: "pointer",
            }}
            onClick={() =>
              handleGenerateReportClick({
                setFullReportVisible,
                setFullReportLoading,
                setFullReportContent,
                setCanGenerateReport,
                fullReportTaskIdRef,
                selectedConversationId: selectedConversationId,
                knowledgeBases,
                directModelConversations,
                antMessage,
                messages,
                handleGenerateFullReport,
                handleGenerateChapterContent,
                selectedKbIdMap,
                saveEssay,
                putQuestion,
                updateMessagesCallback,
              })
            }
          >
            基于大纲生成报告文档
          </button>
        </div>
      )}

      {/* 非智慧报告模式的输入框 */}
      {!(showReport && isFaqVisible) && (
        <StickyInputContainer
          isSidebarCollapsed={isSidebarCollapsed}
          isFaqVisible={isFaqVisible}
          isConversationSidebarVisible={isConversationSidebarVisible}
          isLoadingRecommend={isLoadingRecommend}
        >
          {!fullReportVisible && (
            <TextAreaWithButton
              hasKnowledgeBase={knowledgeBases.length > 0}
              isKnowledgeSearch={isKnowledgeSearch}
              setIsKnowledgeSearch={setIsKnowledgeSearch}
              value={inputValue}
              onChange={(value) => setInputValue(value)}
              onPressEnter={() => handleSendMessage(inputValue, 0, selectedConversationId)}
              onButtonClick={() => handleSendMessage(inputValue, 0, selectedConversationId)}
              onPause={handlePauseResume}
              isLoading={isLoading}
              isProcessing={isProcessing}
              isSending={!isPaused && isProcessing}
              isPaused={isPaused}
              buttonColor={buttonColor}
              isSettingDisPlay={isSettingDisPlay}
              isLoadingRecommend={isLoadingRecommend}
              selectedKnowledgeBase={selectedKnowledgeBase}
              knowledgeBases={knowledgeBases}
              selectedConversationId={selectedConversationId}
              uploadedFiles={uploadedFiles}
              setUploadedFiles={setUploadedFiles}
              handleNewConversation={handleNewConversation}
              handleSetUploadResult={handleSetUploadResult}
              handleDeleteFile={handleDeleteFile}
              setModelName={setModelName}
              handleChangeConversationModel={handleChangeConversationModel}
              directModelConversations={directModelConversations}
              modelName={modelName}
              showReport={showReport}
              richTemplate={richTemplate}
            />
          )}
        </StickyInputContainer>
      )}

      {/* 底部提示 */}
      <StickyDisclaimerContainer
        isSidebarCollapsed={isSidebarCollapsed}
        isConversationSidebarVisible={isConversationSidebarVisible}
      >
        内容由AI生成，请仔细甄别
      </StickyDisclaimerContainer>
    </ChatContainer>
  );

};

// ============ 样式组件 ============

const ChatContainer = styled.div`
  display: flex;
  flex-direction: column;
  flex-grow: 1;
  overflow: hidden;
  height: 100%;
  transition: height 0.3s ease;
  margin: 0 auto;

  @media (max-width: 768px) {
    width: auto;
  }
`;

// 智慧报告欢迎页面的整体容器
const ReportWelcomeContainer = styled.div<{
  isSidebarCollapsed: boolean;
  isConversationSidebarVisible: boolean;
}>`
  position: fixed;
  top: 64px;
  bottom: 40px;
  left: calc(
    ${({ isSidebarCollapsed }) => (isSidebarCollapsed ? "80px" : "250px")} +
    ${({ isConversationSidebarVisible }) => (isConversationSidebarVisible ? "250px" : "0px")}
  );
  right: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 20px;
  overflow-y: auto;
  transition: left 0.3s ease;
`;

const ReportWelcomeContent = styled.div`
  display: flex;
  flex-direction: column;
  align-items: center;
  width: 100%;
  max-width: 800px;
  gap: 16px;
`;

// FaqSection 包装器 - 不再使用绝对定位
const FaqWrapper = styled.div`
  display: flex;
  flex-direction: column;
  align-items: center;
  margin-bottom: 16px;
`;

// 输入框容器 - 不再使用固定定位（在智慧报告模式下）
const InputWrapper = styled.div`
  width: 100%;
  max-width: 800px;
`;

// 原有的 StickyInputContainer 用于非智慧报告模式
const StickyInputContainer = styled.div<{
  isSidebarCollapsed: boolean;
  isFaqVisible: boolean;
  isConversationSidebarVisible: boolean;
  isLoadingRecommend: boolean;
}>`
  position: fixed;
  bottom: ${({ isLoadingRecommend, isFaqVisible }) =>
    isLoadingRecommend ? "33px" : isFaqVisible ? "50%" : "33px"};
  transform: ${({ isLoadingRecommend, isFaqVisible, isConversationSidebarVisible }) =>
    isLoadingRecommend
      ? "translateX(-50%)"
      : isFaqVisible
        ? isConversationSidebarVisible
          ? "translate(-50%, 120%)"
          : "translate(-50%, 70%)"
        : "translateX(-50%)"};
  align-items: end;
  border-radius: 15px;
  width: 55%;
  left: calc(
    50% +
      ${({ isSidebarCollapsed, isConversationSidebarVisible }) =>
    isSidebarCollapsed
      ? isConversationSidebarVisible
        ? "160px"
        : "30px"
      : isConversationSidebarVisible
        ? "250px"
        : "125px"}
  );
  transition: left 0.3s ease, bottom 0.3s ease;
  z-index: 10;
  max-width: 800px;

  @media (max-width: 768px) {
    width: 90%;
  }

  @media (max-width: 480px) {
    width: 95%;
    left: 50%;
  }
`;

// 底部提示
const StickyDisclaimerContainer = styled.div<{
  isSidebarCollapsed: boolean;
  isConversationSidebarVisible: boolean;
}>`
  position: fixed;
  bottom: 5px;
  color: #8c8c8c;
  font-weight: lighter;
  font-size: 0.9em;
  text-align: center;
  left: calc(
    50% +
      ${(props) =>
    props.isSidebarCollapsed
      ? props.isConversationSidebarVisible
        ? "160px"
        : "30px"
      : props.isConversationSidebarVisible
        ? "250px"
        : "125px"}
  );
  transform: translateX(-50%);
  transition: left 0.3s ease;
  z-index: 5;

  @media (max-width: 768px) {
    left: 50%;
  }
`;


export default MainChatArea;
