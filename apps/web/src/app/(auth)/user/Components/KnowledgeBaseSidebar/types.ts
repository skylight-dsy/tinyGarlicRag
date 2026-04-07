import { Conversation, KnowledgeBase } from "src/types/knowledgeBase";

export interface KnowledgeBaseSidebarProps {
  directModelConversations: Conversation[];
  knowledgeBases: KnowledgeBase[];
  selectedKnowledgeBase: number | null;
  selectedConversationId: string | null;
  isSidebarCollapsed: boolean;
  onCollapse: (collapsed: boolean) => void;
  onKnowledgeBaseChange: (id: number | null) => void;
  onConversationChange: (id: string | null) => void;
  onNewConversation: (knowledgeBaseId: number) => void;
  onRenameConversation: (conversationId: string, name: string) => void;
  onDeleteConversation: (conversationId: string | string[], callback?: () => void) => void;
  isConversationSidebarVisible: boolean;
  setIsConversationSidebarVisible: (visible: boolean) => void;
  onChatWithAgent: () => void;
  setShowChatWithAgent: (show: boolean) => void;
  handleClearAllDirectModelConversations: () => void;
  handleClearAllAgentConversations: () => void;
  handleDeleteUserConversationsInKnowledgeBase: (knowledgeBaseId: number | number[]) => void;
  handleWithReport: () => void;
  setShowReport: (show: boolean) => void;
  setFullReportVisible: (visible: boolean) => void;
  setCanGenerateReport: (canGenerate: boolean) => void;
  onWidthChange?: (width: number) => void;
  knowledgeBaseStatus: "loading" | "error" | "success";
  headerVisible: boolean;
  setHeaderVisible: (headerVisible: boolean) => void;
  directModelConversationsRefetch: () => void;
  // 新增：按会话ID的加载状态
  loadingMap?: Map<string, boolean>;
  isMobile?: boolean;
}

export interface KnowledgeBaseSidebarRef {
  handleKnowledgeBaseClick: (id: number) => void;
}

export const CONVERSATION_LIMIT = 5;
export const AGENT_LIMIT = 5;
