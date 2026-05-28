import { DownOutlined } from "@ant-design/icons";
import { message as antMessage } from "antd";
import React, { useCallback, useEffect, useRef, useState } from "react";
import MessageListContainer from "src/app/(auth)/user/Components/MessageList/MessageListContainer";
import FaqSection from "src/app/(auth)/user/Components/QuestionSection";
import { FilePreviewPanel } from "src/app/(auth)/user/Components/TextAreaWithButton/components/FilePreviewDrawer";
import TextAreaWithButton from "src/app/(auth)/user/Components/TextAreaWithButton/index";
import { handleGenerateFullReport } from "src/app/(auth)/user/Hooks/handleGenerateFullReport";
import { handleGenerateReportClick } from "src/app/(auth)/user/Hooks/handleGenerateReportClick";
import { trpc } from "src/server/trpc/api";
import { categories } from "src/utils/chat/categories";
import { handleDislike, handleLike } from "src/utils/chat/feedBackHandler";
import { getMessages } from "src/utils/chat/findChat";

import { useIsMobile } from "../../Hooks/useIsMobile";
import KnowledgeBaseList from "../KnowledgeRecommendList";
import GenerateReportButton from "./GenerateReportButton";
import ReportWelcomeSection from "./ReportWelcomeSection";
import {
  ChatContainer,
  ConversationLoadingOverlay,
  LoadingSpinner,
  LoadingText,
  ModelWelcomeContainer,
  ScrollFadeWrapper,
  ScrollToBottomBtn,
  StickyDisclaimerContainer,
  StickyInputContainer,
} from "./styles";
import { MainChatAreaProps } from "./types";

const CONVERSATION_SIDEBAR_WIDTH = 250;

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
    sidebarWidth,
    isConversationLoading,
    preferredModel,
    contextCutoffMap,
    richTemplate,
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
    handleClearContext,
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
    setPreferredModel,
    setRichTemplate,
  } = callbacks;

  const isMobile = useIsMobile();

  const putDislikeQuestion = trpc.knowledge.putDislikeQuestion.useMutation();
  const deleteDislikeQuestion = trpc.knowledge.deleteDislikeQuestion.useMutation();
  const sendFeedback = trpc.chat.sendFeedback.useMutation();
  const updateUserConversation = trpc.knowledge.updateUserConversation.useMutation();
  const saveEssay = trpc.chat.saveEssay.useMutation();
  const putQuestion = trpc.knowledge.saveUserConversation.useMutation();

  const [fullReportLoading, setFullReportLoading] = useState(false);
  const [showScrollBtn, setShowScrollBtn] = useState(false);
  const [selectedKbIdMap, setSelectedKbIdMap] = useState<Record<number, Set<string>>>({});
  const fullReportTaskIdRef = useRef(0);
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  // 文件预览面板状态
  const [previewFile, setPreviewFile] = useState<{
    fileName: string;
    fileSize?: number;
    fileType?: string;
  } | null>(null);
  const [previewPanelWidth, setPreviewPanelWidth] = useState(420);
  const handlePreviewFile = useCallback(
    (file: { fileName: string; fileSize?: number; fileType?: string }) => {
      setPreviewFile(file);
    },
    [],
  );
  const handleClosePreview = useCallback(() => setPreviewFile(null), []);

  // 监听滚动，超过阈值时显示回底部按钮
  useEffect(() => {
    const el = scrollContainerRef.current;
    if (!el) return;
    const onScroll = () => {
      const distFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
      setShowScrollBtn(distFromBottom > 150);
    };
    el.addEventListener("scroll", onScroll, { passive: true });
    return () => el.removeEventListener("scroll", onScroll);
  }, [scrollContainerRef]);

  const handleScrollToBottom = useCallback(() => {
    const el = scrollContainerRef.current;
    if (el) el.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
  }, [scrollContainerRef]);

  const mainSidebarWidth = isSidebarCollapsed ? 80 : sidebarWidth;
  const totalSidebarOffset = mainSidebarWidth + (isConversationSidebarVisible ? CONVERSATION_SIDEBAR_WIDTH : 0);
  const previewOpen = previewFile !== null;
  const previewOffset = previewOpen ? previewPanelWidth : 0;
  const centerLeft = isMobile
    ? "50%"
    : `calc(50% + ${totalSidebarOffset / 2}px - ${previewOffset / 2}px)`;

  const currentMessages = getMessages(selectedConversationId, messages);
  const showLoadingOverlay = isConversationLoading && currentMessages.length === 0;
  const currentContextCutoff = contextCutoffMap.get(selectedConversationId || "") ?? 0;

  // 切换对话时计算一次底部距离
  useEffect(() => {
    const el = scrollContainerRef.current;
    if (!el) return;
    const distFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
    setShowScrollBtn(distFromBottom > 150);
  }, [selectedKnowledgeBase, selectedConversationId]);

  const handleFeedback = (query: string, answer: string, feedback: number) => {
    if (!selectedKnowledgeBase) {
      antMessage.success("反馈成功");
      return;
    }
    sendFeedback.mutate(
      { query, answer, feedback, username: username ?? "", knowledgeBaseID: selectedKnowledgeBase },
      {
        onSuccess: () => antMessage.success("反馈成功"),
        onError: (error) => antMessage.error("反馈失败: " + (error as any)?.message || ""),
      },
    );
  };

  const handleKbChange = (chapterIdx: number, kbId: string, checked: boolean) => {
    setSelectedKbIdMap((prev) => {
      const prevSet: Set<string> = prev[chapterIdx] ? new Set(prev[chapterIdx]) : new Set<string>();
      if (checked) prevSet.add(kbId);
      else prevSet.delete(kbId);
      return { ...prev, [chapterIdx]: prevSet } as Record<number, Set<string>>;
    });
  };

  const updateMessageFeedback = async (text: string, feedbackGiven: boolean, disliked?: number) => {
    if (!selectedConversationId) {
      console.warn("未选中会话，无法更新反馈状态");
      return;
    }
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
        updatedMessages.map((msg) => ({ ...msg, disliked: msg.disliked })),
      );
      return updatedMap;
    });
  };

  const updateMessagesCallback
  = (cb: (prev: import("src/models/message").Message[]) => import("src/models/message").Message[]) => {
    setMessages((prevMap) => {
      const oldList = prevMap.get(selectedConversationId || "") || [];
      const newList = cb(oldList);
      const newMap = new Map(prevMap);
      newMap.set(selectedConversationId || "", newList);
      return newMap;
    });
  };

  useEffect(() => {
    if (fullReportVisible) setCanGenerateReport(false);
  }, [fullReportVisible]);

  return (
    <ChatContainer $previewWidth={previewOffset}>
      {/* 智慧报告欢迎页面 */}
      {showReport && isFaqVisible && (
        <ReportWelcomeSection
          totalSidebarOffset={totalSidebarOffset}
          titleColor={titleColor}
          fontColor={fontColor}
          buttonColor={buttonColor}
          isKnowledgeSearch={isKnowledgeSearch}
          setIsKnowledgeSearch={setIsKnowledgeSearch}
          inputValue={inputValue}
          setInputValue={setInputValue}
          onSendMessage={() => handleSendMessage(inputValue, 0, selectedConversationId)}
          handlePauseResume={handlePauseResume}
          isLoading={isLoading}
          isProcessing={isProcessing}
          isPaused={isPaused}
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
          richTemplate={richTemplate}
          setRichTemplate={setRichTemplate}
          preferredModel={preferredModel}
          setPreferredModel={setPreferredModel}
          isFaqVisible={isFaqVisible}
        />
      )}

      {/* 非智慧报告欢迎页面的 FaqSection */}
      {isFaqVisible && !showReport && (
        <ModelWelcomeContainer totalSidebarOffset={totalSidebarOffset}>
          <FaqSection
            categories={categories}
            titleColor={titleColor}
            fontColor={fontColor}
            selectedKnowledgeBase={selectedKnowledgeBase}
            showReport={showReport}
            onQuickAction={(prompt, template) => {
              setInputValue(prompt);
              setRichTemplate(template);
            }}
          />
        </ModelWelcomeContainer>
      )}

      {/* 消息列表区域 */}
      <ScrollFadeWrapper
        style={{
          marginLeft: (!isMobile && isConversationSidebarVisible) ? `${CONVERSATION_SIDEBAR_WIDTH}px` : "0px",
          height: fullReportVisible ? "97%" : "79%",
          display: showReport && isFaqVisible ? "none" : "block",
        }}
      >
        <div
          ref={scrollContainerRef}
          style={{
            height: "100%",
            overflow: "auto",
            position: "relative",
          }}
        >
          {showLoadingOverlay && (
            <ConversationLoadingOverlay>
              <LoadingSpinner />
              <LoadingText>加载对话中...</LoadingText>
            </ConversationLoadingOverlay>
          )}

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
              scrollContainerRef={scrollContainerRef}
              messages={currentMessages}
              textColor={textColor}
              iconColor={iconColor}
              copyIcons={copyIcons}
              handleCopyCode={handleCopyCode}
              showReport={showReport}
              handleLike={(message, index) =>
                handleLike(message, handleFeedback, index, currentMessages,
                  updateMessageFeedback, selectedKnowledgeBase ?? 0)
              }
              handleDislike={(message, index) =>
                handleDislike(
                  message, index,
                  messages.get(selectedConversationId || "") || [],
                  updateMessageFeedback, putDislikeQuestion, deleteDislikeQuestion,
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
              contextCutoff={currentContextCutoff}
              modelName={modelName}
              onPreviewFile={handlePreviewFile}
            />
          )}
        </div>
      </ScrollFadeWrapper>

      {/* 回到底部按钮 */}
      <ScrollToBottomBtn
        $visible={showScrollBtn}
        onClick={handleScrollToBottom}
        style={{ left: centerLeft }}
      >
        <DownOutlined />
        回到最新
      </ScrollToBottomBtn>

      {/* 生成报告按钮 */}
      {showReport && !(isProcessing && !isPaused) && selectedConversationId && canGenerateReport && (
        <GenerateReportButton
          centerLeft={centerLeft}
          onClick={() => {
            handleScrollToBottom();
            handleGenerateReportClick({
              setFullReportVisible,
              setFullReportLoading,
              setFullReportContent,
              setCanGenerateReport,
              fullReportTaskIdRef,
              selectedConversationId,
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
            });
          }}
        />
      )}

      {/* 非智慧报告模式的输入框 */}
      {!(showReport && isFaqVisible) && (
        <StickyInputContainer
          $isSidebarCollapsed={isSidebarCollapsed}
          $isFaqVisible={isFaqVisible}
          $isConversationSidebarVisible={isConversationSidebarVisible}
          $isLoadingRecommend={isLoadingRecommend}
          style={{ left: centerLeft }}
        >
          {!fullReportVisible && (
            <TextAreaWithButton
              hasKnowledgeBase={knowledgeBases.length > 0}
              isKnowledgeSearch={isKnowledgeSearch}
              setIsKnowledgeSearch={setIsKnowledgeSearch}
              value={inputValue}
              onChange={setInputValue}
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
              preferredModel={preferredModel}
              setPreferredModel={setPreferredModel}
              setRichTemplate={setRichTemplate}
              isFaqVisible={isFaqVisible}
              onClearContext={() => handleClearContext(selectedConversationId)}
            />
          )}
        </StickyInputContainer>
      )}

      {/* 底部提示 */}
      <StickyDisclaimerContainer
        $isSidebarCollapsed={isSidebarCollapsed}
        $isConversationSidebarVisible={isConversationSidebarVisible}
        style={{ left: centerLeft }}
      >
        内容由AI生成，请仔细甄别
      </StickyDisclaimerContainer>

      {/* 文件预览面板 */}
      <FilePreviewPanel
        open={previewFile !== null}
        width={previewPanelWidth}
        onWidthChange={setPreviewPanelWidth}
        onClose={handleClosePreview}
        fileName={previewFile?.fileName}
        fileSize={previewFile?.fileSize}
        fileType={previewFile?.fileType}
        onFillInput={(text) => setInputValue(text)}
      />
    </ChatContainer>
  );
};

export default MainChatArea;
export type { Callbacks,MainChatAreaProps, StateProps, UIProps } from "./types";
