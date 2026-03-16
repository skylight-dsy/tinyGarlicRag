import { useEffect, useRef, useState } from "react";
import type { Message } from "src/models/message";
import type { SanitizedKnowledgeBase } from "src/server/trpc/route/user/getRecommendKnowledge";
import { useUserStore } from "src/store/userStore";
import type { Conversation, KnowledgeBase } from "src/types/knowledgeBase";

export function useChatState() {
  const { envVariables } = useUserStore();

  // 聊天输入：每个知识库+会话 一个输入
  const DEFAULT_KB_KEY = "none";
  const DEFAULT_CONV_KEY = "none";
  const [inputValuesMap, setInputValuesMap] = useState<Map<string, string>>(new Map());

  // 当前选中的知识库和会话
  const [selectedKnowledgeBase, setSelectedKnowledgeBase] = useState<number | null>(null);
  const [selectedConversationId, setSelectedConversationId] = useState<string | null>(null);

  // 生成唯一key，三种情况都能区分
  const currentInputKey = `${selectedKnowledgeBase ?? DEFAULT_KB_KEY}-${selectedConversationId ?? DEFAULT_CONV_KEY}`;

  // 当前输入内容
  const inputValue = inputValuesMap.get(currentInputKey) ?? "";

  // setter：只影响当前key的输入
  const setInputValue = (valueOrUpdater: string | ((prev: string) => string)) => {
    setInputValuesMap((prev) => {
      const next = new Map(prev);
      const prevVal = prev.get(currentInputKey) ?? "";
      const nextVal = typeof valueOrUpdater === "function"
        ? (valueOrUpdater as (p: string) => string)(prevVal)
        : valueOrUpdater;
      next.set(currentInputKey, nextVal);
      return next;
    });
  };

  // 工具函数：清空指定kbId-convId的输入（可选）
  const clearInputFor = (kbId?: number | null, convId?: string | null) => {
    const key = `${kbId ?? DEFAULT_KB_KEY}-${convId ?? DEFAULT_CONV_KEY}`;
    setInputValuesMap((prev) => {
      const next = new Map(prev);
      next.delete(key);
      return next;
    });
  };

  // 消息数据
  const [messages, setMessages] = useState<Map<string, Message[]>>(new Map());

  // 暂停/继续
  const [isPaused, setIsPaused] = useState(false);
  const isPausedRef = useRef(false);

  // FAQ显示
  const [isFaqVisible, setIsFaqVisible] = useState(true);

  // 侧边栏收起
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);

  // 上传相关
  const [uploadedFiles, setUploadedFiles] = useState<any[]>([]);
  const [uploadResult, setUploadResult] = useState<string[]>([""]);

  // 推荐相关
  const [recommendedKnowledgeBases, setRecommendedKnowledgeBases] = useState<SanitizedKnowledgeBase[] | null>(null);
  const [isLoadingRecommend, setIsLoadingRecommend] = useState(false);
  const [recommendedText, setRecommendedText] = useState<string | null>(null);

  // 智能体和对话
  const [knowledgeBases, setKnowledgeBases] = useState<KnowledgeBase[]>([]);
  const [directModelConversations, setDirectModelConversations] = useState<Conversation[]>([]);
  const [activeKnowledgeBase, setActiveKnowledgeBase] = useState<KnowledgeBase | null>(null);

  // 聊天状态
  const [isLoading, setIsLoading] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);

  // 其它UI状态
  const [showChatWithAgent, setShowChatWithAgent] = useState(false);
  const [isConversationSidebarVisible, setIsConversationSidebarVisible] = useState(false);
  const [isKnowledgeSearch, setIsKnowledgeSearch] = useState(false);
  const [modelName, setModelName] = useState<string>(envVariables.MODEL_V3 ?? "");
  const [expanded, setExpanded] = useState<string | null>(null);
  const [hoveredCodeBlock, setHoveredCodeBlock] = useState<number | null>(null);
  const [isModalVisible, setIsModalVisible] = useState(false);
  const [copyIcons, setCopyIcons] = useState<Record<number, React.ReactNode>>({});
  const [showReport, setShowReport] = useState(false);
  const [fullReportContent, setFullReportContent] = useState("");
  const [canGenerateReport, setCanGenerateReport] = useState(true);
  const [sidebarWidth, setSidebarWidth] = useState(250);
  // 消息队列
  const [queuedMessages, setQueuedMessages] = useState<Message[]>([]);

  // ref
  const abortControllerRef = useRef<AbortController | null>(null);
  const [fullReportVisible, setFullReportVisible] = useState(false);

  // 封装一些常用操作
  const updateMessages = (conversationId: string, newMessages: Message[]) => {
    if (newMessages.length === 0) return;
    setMessages((prev) => {
      const updated = new Map(prev);
      updated.set(conversationId, newMessages);
      return updated;
    });
  };

  const appendMessage = (conversationId: string, newMessage: Message) => {
    setMessages((prev) => {
      const updated = new Map(prev);
      const existing = updated.get(conversationId) || [];
      updated.set(conversationId, [...existing, newMessage]);
      return updated;
    });
  };

  useEffect(() => {
    if (envVariables.MODEL_V3) {
      setModelName(envVariables.MODEL_V3);
    }
  }, [envVariables.MODEL_V3]);

  return {
    inputValue, setInputValue,
    clearInputFor,
    messages, setMessages, updateMessages, appendMessage,
    isPaused, setIsPaused, isPausedRef,
    isFaqVisible, setIsFaqVisible,
    isSidebarCollapsed, setIsSidebarCollapsed,
    selectedKnowledgeBase, setSelectedKnowledgeBase,
    selectedConversationId, setSelectedConversationId,
    uploadedFiles, setUploadedFiles,
    uploadResult, setUploadResult,
    recommendedKnowledgeBases, setRecommendedKnowledgeBases,
    isLoadingRecommend, setIsLoadingRecommend,
    recommendedText, setRecommendedText,
    knowledgeBases, setKnowledgeBases,
    directModelConversations, setDirectModelConversations,
    activeKnowledgeBase, setActiveKnowledgeBase,
    isLoading, setIsLoading,
    isProcessing, setIsProcessing,
    showChatWithAgent, setShowChatWithAgent,
    isConversationSidebarVisible, setIsConversationSidebarVisible,
    isKnowledgeSearch, setIsKnowledgeSearch,
    modelName, setModelName,
    expanded, setExpanded,
    hoveredCodeBlock, setHoveredCodeBlock,
    isModalVisible, setIsModalVisible,
    copyIcons, setCopyIcons,
    queuedMessages, setQueuedMessages,
    abortControllerRef,
    showReport, setShowReport,
    fullReportContent, setFullReportContent,
    fullReportVisible, setFullReportVisible,
    canGenerateReport, setCanGenerateReport,
    sidebarWidth,setSidebarWidth,
  };
}
