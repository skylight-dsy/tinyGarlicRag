import { useEffect, useRef, useState } from "react";
import type { Message } from "src/models/message";
import type { SanitizedKnowledgeBase } from "src/server/trpc/route/user/getRecommendKnowledge";
import { useUserStore } from "src/store/userStore";
import type { Conversation, KnowledgeBase } from "src/types/knowledgeBase";

import { TemplatePart } from "../Components/TextAreaWithButton/components/RichEditableInput";

export function useChatState() {
  const { envVariables } = useUserStore();

  // 聊天输入：每个知识库+会话 一个输入
  const DEFAULT_KB_KEY = "none";
  const DEFAULT_CONV_KEY = "none";
  const [inputValuesMap, setInputValuesMap] = useState<Map<string, string>>(new Map());

  // 当前选中的知识库和会话
  const [selectedKnowledgeBase, setSelectedKnowledgeBase] = useState<number | null>(null);
  const [selectedConversationId, setSelectedConversationId] = useState<string | null>(null);

  // 生成唯一key
  const currentInputKey = `${selectedKnowledgeBase ?? DEFAULT_KB_KEY}-${selectedConversationId ?? DEFAULT_CONV_KEY}`;

  // 当前输入内容
  const inputValue = inputValuesMap.get(currentInputKey) ?? "";

  const setInputValue = (valueOrUpdater: string | ((prev: string) => string), inputKey?: string) => {
    setInputValuesMap((prev) => {
      const next = new Map(prev);
      const key = inputKey ?? currentInputKey;
      const prevVal = prev.get(key) ?? "";
      const nextVal = typeof valueOrUpdater === "function"
        ? (valueOrUpdater as (p: string) => string)(prevVal)
        : valueOrUpdater;
      next.set(key, nextVal);
      return next;
    });
  };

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

  // 每个会话的加载状态
  const [loadingMap, setLoadingMap] = useState<Map<string, boolean>>(new Map());
  const [processingMap, setProcessingMap] = useState<Map<string, boolean>>(new Map());

  // 获取当前会话的加载状态
  const isLoading = selectedConversationId ? (loadingMap.get(selectedConversationId) ?? false) : false;
  const isProcessing = selectedConversationId ? (processingMap.get(selectedConversationId) ?? false) : false;

  // 设置指定会话的加载状态
  const setIsLoading = (conversationId: string, loading: boolean) => {
    setLoadingMap((prev) => {
      const next = new Map(prev);
      if (loading) {
        next.set(conversationId, true);
      } else {
        next.delete(conversationId);
      }
      return next;
    });
  };

  const setIsProcessing = (conversationId: string, processing: boolean) => {
    setProcessingMap((prev) => {
      const next = new Map(prev);
      if (processing) {
        next.set(conversationId, true);
      } else {
        next.delete(conversationId);
      }
      return next;
    });
  };

  // 检查指定会话是否正在加载
  const isConversationLoading = (conversationId: string) => loadingMap.get(conversationId) ?? false;
  const isConversationProcessing = (conversationId: string) => processingMap.get(conversationId) ?? false;

  // 检查是否有任何会话正在加载（用于全局状态显示）
  const isAnyLoading = loadingMap.size > 0;
  const isAnyProcessing = processingMap.size > 0;

  // ========== 按会话ID存储暂停状态 ==========
  const [pausedMap, setPausedMap] = useState<Map<string, boolean>>(new Map());
  const pausedRefMap = useRef<Map<string, boolean>>(new Map());

  const isPaused = selectedConversationId ? (pausedMap.get(selectedConversationId) ?? false) : false;

  const setIsPaused = (conversationId: string, paused: boolean) => {
    setPausedMap((prev) => {
      const next = new Map(prev);
      if (paused) {
        next.set(conversationId, true);
      } else {
        next.delete(conversationId);
      }
      return next;
    });
    pausedRefMap.current.set(conversationId, paused);
  };

  const isPausedRef = (conversationId: string) => pausedRefMap.current.get(conversationId) ?? false;

  // ========== 按会话ID存储上下文 cutoff 下标 ==========
  // cutoff 表示「有效上下文的起始下标」，小于 cutoff 的历史消息不会作为上下文发给大模型
  const [contextCutoffMap, setContextCutoffMap] = useState<Map<string, number>>(new Map());

  const getContextCutoff = (conversationId: string) =>
    contextCutoffMap.get(conversationId) ?? 0;

  const setContextCutoff = (conversationId: string, cutoffIndex: number) => {
    setContextCutoffMap((prev) => {
      const next = new Map(prev);
      if (cutoffIndex > 0) {
        next.set(conversationId, cutoffIndex);
      } else {
        next.delete(conversationId);
      }
      return next;
    });
  };

  // ========== 按会话ID存储 AbortController ==========
  const abortControllerMap = useRef<Map<string, AbortController>>(new Map());

  const getAbortController = (conversationId: string) => {
    return abortControllerMap.current.get(conversationId) ?? null;
  };

  const setAbortController = (conversationId: string, controller: AbortController | null) => {
    if (controller) {
      abortControllerMap.current.set(conversationId, controller);
    } else {
      abortControllerMap.current.delete(conversationId);
    }
  };

  const [xiaosuanPreferredModel, setXiaosuanPreferredModel] = useState<string>(
    localStorage.getItem("xiaosuan_preferred_model") ??
    envVariables.MODEL_V3 ?? "");

  useEffect(() => {
    localStorage.setItem("xiaosuan_preferred_model", xiaosuanPreferredModel);
  }, [xiaosuanPreferredModel]);

  const [agentPreferredModel, setAgentPreferredModel] = useState<string>(
    localStorage.getItem("agent_preferred_model") ??
    envVariables.LLM_V3 ?? "");

  useEffect(() => {
    localStorage.setItem("agent_preferred_model", agentPreferredModel);
  }, [agentPreferredModel]);

  const [reportPreferredModel, setReportPreferredModel] = useState<string>(
    localStorage.getItem("report_preferred_model") ??
    envVariables.LLM_V3 ?? "");

  useEffect(() => {
    localStorage.setItem("report_preferred_model", reportPreferredModel);
  }, [reportPreferredModel]);

  // ========== 其他状态保持不变 ==========
  const [isFaqVisible, setIsFaqVisible] = useState(true);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [uploadedFiles, setUploadedFiles] = useState<any[]>([]);
  const [uploadResult, setUploadResult] = useState<string[]>([""]);
  const [recommendedKnowledgeBases, setRecommendedKnowledgeBases] = useState<SanitizedKnowledgeBase[] | null>(null);
  const [isLoadingRecommend, setIsLoadingRecommend] = useState(false);
  const [recommendedText, setRecommendedText] = useState<string | null>(null);
  const [knowledgeBases, setKnowledgeBases] = useState<KnowledgeBase[]>([]);
  const [directModelConversations, setDirectModelConversations] = useState<Conversation[]>([]);
  const [activeKnowledgeBase, setActiveKnowledgeBase] = useState<KnowledgeBase | null>(null);
  const [showChatWithAgent, setShowChatWithAgent] = useState(false);
  const [isConversationSidebarVisible, setIsConversationSidebarVisible] = useState(false);
  const [isKnowledgeSearch, setIsKnowledgeSearch] = useState(false);
  const [modelName, setModelName] = useState<string>("");
  const [expanded, setExpanded] = useState<string | null>(null);
  const [hoveredCodeBlock, setHoveredCodeBlock] = useState<number | null>(null);
  const [isModalVisible, setIsModalVisible] = useState(false);
  const [copyIcons, setCopyIcons] = useState<Record<number, React.ReactNode>>({});
  const [showReport, setShowReport] = useState(false);
  const [fullReportContent, setFullReportContent] = useState("");
  const [canGenerateReport, setCanGenerateReport] = useState(true);
  const [sidebarWidth, setSidebarWidth] = useState(250);
  const [queuedMessages, setQueuedMessages] = useState<Message[]>([]);
  const [fullReportVisible, setFullReportVisible] = useState(false);
  // 新增
  const [richTemplate, setRichTemplate] = useState<TemplatePart[] | undefined>(undefined);

  // 保留旧的 ref（兼容性）
  const abortControllerRef = useRef<AbortController | null>(null);
  const isPausedRefLegacy = useRef(false);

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

  return {
    inputValue, setInputValue,
    clearInputFor,
    messages, setMessages, updateMessages, appendMessage,

    // 新的按会话ID的状态
    isLoading, setIsLoading,
    isProcessing, setIsProcessing,
    isConversationLoading,
    isConversationProcessing,
    isAnyLoading,
    isAnyProcessing,
    loadingMap,
    processingMap,

    // 新的按会话ID的暂停状态
    isPaused, setIsPaused,
    isPausedRef,
    pausedMap,

    // 新的按会话ID的 AbortController
    getAbortController,
    setAbortController,
    abortControllerMap,

    // 按会话ID的上下文 cutoff
    contextCutoffMap,
    getContextCutoff,
    setContextCutoff,

    // 保留旧的（兼容性）
    abortControllerRef,
    isPausedRefLegacy,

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
    showChatWithAgent, setShowChatWithAgent,
    isConversationSidebarVisible, setIsConversationSidebarVisible,
    isKnowledgeSearch, setIsKnowledgeSearch,
    modelName, setModelName,
    expanded, setExpanded,
    hoveredCodeBlock, setHoveredCodeBlock,
    isModalVisible, setIsModalVisible,
    copyIcons, setCopyIcons,
    queuedMessages, setQueuedMessages,
    showReport, setShowReport,
    fullReportContent, setFullReportContent,
    fullReportVisible, setFullReportVisible,
    canGenerateReport, setCanGenerateReport,
    sidebarWidth,setSidebarWidth,
    xiaosuanPreferredModel, setXiaosuanPreferredModel,
    agentPreferredModel, setAgentPreferredModel,
    reportPreferredModel, setReportPreferredModel,
    richTemplate, setRichTemplate,
  };
}
