import { Conversation, KnowledgeBase } from "src/types/knowledgeBase";

import { TemplatePart } from "./components/RichEditableInput";

export interface OptionType {
  value: string;
  label: React.ReactNode;
  icon?: string | null;
  desc?: string | null;
}

export interface UploadedFile {
  uid: string;
  name: string;
  size: number;
  status: "uploading" | "done" | "error";
  isImage: boolean;
  url: string;
  localUrl?: string;
}

export interface TextAreaWithButtonProps {
  value: string;
  onChange: (e: string, inputKey?: string) => void;
  onPressEnter: () => void;
  onButtonClick: () => void;
  onPause: () => void;
  isLoading: boolean;
  isProcessing: boolean;
  isSending: boolean;
  isPaused: boolean;
  buttonColor: string;
  onSettingsClick?: () => void;
  isSettingDisPlay: boolean;
  isKnowledgeSearch: boolean;
  setIsKnowledgeSearch: (isKnowledgeSearch: boolean) => void;
  hasKnowledgeBase: boolean;
  isLoadingRecommend: boolean;
  selectedKnowledgeBase: number | null;
  knowledgeBases: KnowledgeBase[];
  selectedConversationId: string | null;
  uploadedFiles: UploadedFile[];
  setUploadedFiles: React.Dispatch<React.SetStateAction<UploadedFile[]>>;
  handleNewConversation: () => void;
  handleSetUploadResult: (result: string, index: number) => void;
  handleDeleteFile: (index: number) => void;
  setModelName: (modelName: string) => void;
  handleChangeConversationModel: (params: { modelName: string; conversationId: string }) => Promise<void>;
  directModelConversations: Conversation[];
  modelName: string;
  showReport: boolean;
  richTemplate?: TemplatePart[];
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
  setRichTemplate: React.Dispatch<React.SetStateAction<TemplatePart[] | undefined>>;
  isFaqVisible: boolean;
  onClearContext?: () => void;
}
