import React from "react";
import FaqSection from "src/app/(auth)/user/Components/QuestionSection";
import TextAreaWithButton from "src/app/(auth)/user/Components/TextAreaWithButton/index";
import { Conversation, KnowledgeBase } from "src/types/knowledgeBase";
import { categories } from "src/utils/chat/categories";

import ReportTypeButtons from "../ReportTypeButtons/index";
import { TemplatePart } from "../TextAreaWithButton/components/RichEditableInput";
import { FaqWrapper, InputWrapper, ReportWelcomeContainer, ReportWelcomeContent } from "./styles";

interface ReportWelcomeSectionProps {
  totalSidebarOffset: number;
  titleColor: string;
  fontColor: string;
  buttonColor: string;
  isKnowledgeSearch: boolean;
  setIsKnowledgeSearch: (v: boolean) => void;
  inputValue: string;
  setInputValue: (value: string, inputKey?: string) => void;
  onSendMessage: () => void;
  handlePauseResume: () => void;
  isLoading: boolean;
  isProcessing: boolean;
  isPaused: boolean;
  isSettingDisPlay: boolean;
  isLoadingRecommend: boolean;
  selectedKnowledgeBase: number | null;
  knowledgeBases: KnowledgeBase[];
  selectedConversationId: string | null;
  uploadedFiles: any[];
  setUploadedFiles: React.Dispatch<React.SetStateAction<any[]>>;
  handleNewConversation: () => void;
  handleSetUploadResult: (text: string, index: number) => void;
  handleDeleteFile: (index: number) => void;
  setModelName: React.Dispatch<React.SetStateAction<string>>;
  handleChangeConversationModel: (params: {
    modelName: string;
    conversationId: string;
  }) => Promise<void>;
  directModelConversations: Conversation[];
  modelName: string;
  richTemplate: TemplatePart[] | undefined;
  setRichTemplate: React.Dispatch<React.SetStateAction<TemplatePart[] | undefined>>;
  preferredModel: {
    xiaosuan: string;
    agent: string;
    report: string;
  };
  setPreferredModel: {
    xiaosuan: React.Dispatch<React.SetStateAction<string>>;
    agent: React.Dispatch<React.SetStateAction<string>>;
    report: React.Dispatch<React.SetStateAction<string>>;
  }
  isFaqVisible: boolean;
}

const ReportWelcomeSection: React.FC<ReportWelcomeSectionProps> = ({
  totalSidebarOffset,
  titleColor,
  fontColor,
  buttonColor,
  isKnowledgeSearch,
  setIsKnowledgeSearch,
  inputValue,
  setInputValue,
  onSendMessage,
  handlePauseResume,
  isLoading,
  isProcessing,
  isPaused,
  isSettingDisPlay,
  isLoadingRecommend,
  selectedKnowledgeBase,
  knowledgeBases,
  selectedConversationId,
  uploadedFiles,
  setUploadedFiles,
  handleNewConversation,
  handleSetUploadResult,
  handleDeleteFile,
  setModelName,
  handleChangeConversationModel,
  directModelConversations,
  modelName,
  richTemplate,
  setRichTemplate,
  preferredModel,
  setPreferredModel,
  isFaqVisible,
}) => (
  <ReportWelcomeContainer totalSidebarOffset={totalSidebarOffset}>
    <ReportWelcomeContent>
      <FaqWrapper>
        <FaqSection
          categories={categories}
          titleColor={titleColor}
          fontColor={fontColor}
          selectedKnowledgeBase={selectedKnowledgeBase}
          showReport={true}
        />
      </FaqWrapper>
      <InputWrapper>
        <TextAreaWithButton
          hasKnowledgeBase={knowledgeBases.length > 0}
          isKnowledgeSearch={isKnowledgeSearch}
          setIsKnowledgeSearch={setIsKnowledgeSearch}
          value={inputValue}
          onChange={setInputValue}
          onPressEnter={onSendMessage}
          onButtonClick={onSendMessage}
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
          showReport={true}
          richTemplate={richTemplate}
          preferredModel={preferredModel}
          setPreferredModel={setPreferredModel}
          setRichTemplate={setRichTemplate}
          isFaqVisible={isFaqVisible}
        />
      </InputWrapper>
      <ReportTypeButtons
        onSelect={(prompt, template) => {
          setInputValue(prompt);
          setRichTemplate(template);
        }}
      />
    </ReportWelcomeContent>
  </ReportWelcomeContainer>
);

export default ReportWelcomeSection;
