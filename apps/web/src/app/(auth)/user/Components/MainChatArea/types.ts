import React from "react";
import { Message } from "src/models/message";
import { SanitizedKnowledgeBase } from "src/server/trpc/route/user/getRecommendKnowledge";
import { Conversation, KnowledgeBase } from "src/types/knowledgeBase";

import { TemplatePart } from "../TextAreaWithButton/components/RichEditableInput";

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
  sidebarWidth: number;
  isConversationLoading: boolean;
  preferredModel: {
    xiaosuan: string;
    agent: string;
    report: string;
  };
  contextCutoffMap: Map<string, number>;
  richTemplate: TemplatePart[] | undefined;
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
  handleClearContext: (conversationId: string | null) => void;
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
  setInputValue: (value: string, inputKey?: string) => void;
  setHoveredCodeBlock: (index: number | null) => void;
  setUploadedFiles: React.Dispatch<React.SetStateAction<any[]>>;
  setMessages: React.Dispatch<React.SetStateAction<Map<string, Message[]>>>;
  setModelName: React.Dispatch<React.SetStateAction<string>>;
  setFullReportContent: React.Dispatch<React.SetStateAction<string>>;
  setFullReportVisible: React.Dispatch<React.SetStateAction<boolean>>;
  setCanGenerateReport: React.Dispatch<React.SetStateAction<boolean>>;
  setPreferredModel: {
    xiaosuan: React.Dispatch<React.SetStateAction<string>>;
    agent: React.Dispatch<React.SetStateAction<string>>;
    report: React.Dispatch<React.SetStateAction<string>>;
  };
  setRichTemplate: React.Dispatch<React.SetStateAction<TemplatePart[] | undefined>>;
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
