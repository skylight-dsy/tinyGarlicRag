import { Button } from "antd";
import React, { forwardRef, useEffect, useImperativeHandle, useRef, useState } from "react";
import { MenuFoldIcon, MenuUnfoldIcon } from "src/icons/tinyGarlicIcon";
import { trpc } from "src/server/trpc/api";
import { default_agent_jpg } from "src/utils/fetchUrls";

import AgentDetailModal from "../AgentDetailModal";
import AgentHistoryModal from "../AgentHistoryModal";
import ConversationSidebar from "../KnowledgeConversationSiderBar";
import KnowledgeBaseHeader from "../KnowledgeHeader";
import LLMHistoryModal from "../LLMHistoryModal";
import SidebarCollapsedView from "./SidebarCollapsedView";
import SidebarExpandedView from "./SidebarExpandedView";
import { KnowledgeBaseSidebarProps, KnowledgeBaseSidebarRef } from "./types";

const MIN_WIDTH = 180;
const MAX_WIDTH = 480;
const DEFAULT_WIDTH = 250;
const COLLAPSED_WIDTH = 80;
const AUTO_COLLAPSE_THRESHOLD = 150;

const KnowledgeBaseSidebar = forwardRef<KnowledgeBaseSidebarRef, KnowledgeBaseSidebarProps>((
  {
    directModelConversations,
    knowledgeBases,
    selectedKnowledgeBase,
    selectedConversationId,
    isSidebarCollapsed,
    onCollapse,
    onKnowledgeBaseChange,
    onConversationChange,
    onNewConversation,
    onRenameConversation,
    onDeleteConversation,
    isConversationSidebarVisible,
    setIsConversationSidebarVisible,
    onChatWithAgent,
    setShowChatWithAgent,
    handleClearAllDirectModelConversations,
    handleClearAllAgentConversations,
    handleDeleteUserConversationsInKnowledgeBase,
    handleWithReport,
    setShowReport,
    setFullReportVisible,
    setCanGenerateReport,
    onWidthChange,
    knowledgeBaseStatus,
    headerVisible,
    setHeaderVisible,
    directModelConversationsRefetch,
    loadingMap, // 新增：接收 loadingMap
    isMobile,
  },
  ref,
) => {
  const [modalVisible, setModalVisible] = useState<"agentDetail" | "llmHistory" | "agentHistory" | null>(null);
  const [activeKnowledgeBaseId, setActiveKnowledgeBaseId] = useState<number | null>(null);

  const [sidebarWidth, setSidebarWidth] = useState(DEFAULT_WIDTH);
  const sidebarWidthRef = useRef<number>(DEFAULT_WIDTH);
  const isResizing = useRef<boolean>(false);
  const startX = useRef<number>(0);
  const startWidth = useRef<number>(0);
  const wrapperRef = useRef<HTMLDivElement | null>(null);

  const selectedKnowledgeBaseData = knowledgeBases.find((kb) => kb.id === selectedKnowledgeBase) || null;
  const conversationCount = selectedKnowledgeBaseData?.conversations.length ?? 0;

  const { data: knowledgeBaseDetail } = trpc.knowledge.getKnowledgeBases.useQuery(
    activeKnowledgeBaseId || 0,
    { enabled: !!activeKnowledgeBaseId },
  );

  const { data: reportAccessData } = trpc.knowledge.checkReportAccess.useQuery();

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (!isResizing.current) return;
      const delta = e.clientX - startX.current;

      // ✅ 拖拽过程中允许拖到 AUTO_COLLAPSE_THRESHOLD - 1
      // 让用户可以拖到足够小以触发自动折叠
      const newWidth = Math.min(
        MAX_WIDTH,
        Math.max(AUTO_COLLAPSE_THRESHOLD - 1, startWidth.current + delta),
      );
      sidebarWidthRef.current = newWidth;
      if (wrapperRef.current) {
        wrapperRef.current.style.width = `${newWidth}px`;
      }
    };

    const handleMouseUp = () => {
      if (!isResizing.current) return;
      isResizing.current = false;
      document.body.style.userSelect = "";
      document.body.style.cursor = "";

      const finalWidth = sidebarWidthRef.current;

      if (finalWidth < AUTO_COLLAPSE_THRESHOLD) {
        // ✅ 触发自动折叠
        if (wrapperRef.current) {
          wrapperRef.current.style.width = `${COLLAPSED_WIDTH}px`;
        }
        // 重置宽度为默认值，下次展开时恢复正常
        sidebarWidthRef.current = DEFAULT_WIDTH;
        setSidebarWidth(DEFAULT_WIDTH);
        onCollapse(true);
        onWidthChange?.(COLLAPSED_WIDTH);
      } else {
        // ✅ 正常更新，但不能小于 MIN_WIDTH
        const clampedWidth = Math.max(MIN_WIDTH, finalWidth);
        if (wrapperRef.current) {
          wrapperRef.current.style.width = `${clampedWidth}px`;
        }
        sidebarWidthRef.current = clampedWidth;
        setSidebarWidth(clampedWidth);
        onWidthChange?.(clampedWidth);
      }
    };

    document.addEventListener("mousemove", handleMouseMove);
    document.addEventListener("mouseup", handleMouseUp);
    return () => {
      document.removeEventListener("mousemove", handleMouseMove);
      document.removeEventListener("mouseup", handleMouseUp);
    };
  }, [onWidthChange, onCollapse]);

  const handleResizeMouseDown = (e: React.MouseEvent) => {
    e.preventDefault();
    isResizing.current = true;
    startX.current = e.clientX;
    startWidth.current = sidebarWidthRef.current;
    document.body.style.userSelect = "none";
    document.body.style.cursor = "col-resize";
  };

  const handleKnowledgeBaseClick = (id: number) => {
    onKnowledgeBaseChange(id);
    setIsConversationSidebarVisible(true);
    setShowChatWithAgent(false);
  };

  useImperativeHandle(ref, () => ({ handleKnowledgeBaseClick }));

  const handleListItemClick = (kb: { id: number }) => {
    handleKnowledgeBaseClick(kb.id);
    onConversationChange(null);
    setModalVisible(null);
    const kbData = knowledgeBases.find((k) => k.id === kb.id);
    if (kbData && kbData.name === "智慧报告") {
      setHeaderVisible(true);
      setShowReport(true);
    } else {
      setShowReport(false);
      setHeaderVisible(true);
    }
  };

  const handleViewDetails = (kb: { id: number }) => {
    setActiveKnowledgeBaseId(kb.id);
    setModalVisible("agentDetail");
  };

  const handleNewChat = () => {
    onConversationChange(null);
    onKnowledgeBaseChange(null);
    setIsConversationSidebarVisible(false);
    setShowChatWithAgent(false);
    setShowReport(false);
    setFullReportVisible(false);
    setCanGenerateReport(true);
  };

  const handleChatWithKB = () => {
    onChatWithAgent();
    setIsConversationSidebarVisible(false);
    onKnowledgeBaseChange(null);
    onConversationChange(null);
    setCanGenerateReport(true);
    setShowReport(false);
    setFullReportVisible(false);
  };

  const handleDirectModelConversationClick = (id: string) => {
    onConversationChange(id);
    onKnowledgeBaseChange(null);
    setIsConversationSidebarVisible(false);
    setShowChatWithAgent(false);
    setShowReport(false);
  };

  const handleAgentConversationClick = (kbId: number, convId: string) => {
    handleListItemClick({ id: kbId });
    onConversationChange(convId);
  };

  const allDisplayKnowledgeBases = [...knowledgeBases]
    .filter((kb) => kb.conversations && kb.conversations.length > 0)
    .sort((a, b) => {
      const aLatest = Math.max(...a.conversations.map((c) => new Date(c.updateTime).getTime()));
      const bLatest = Math.max(...b.conversations.map((c) => new Date(c.updateTime).getTime()));
      return bLatest - aLatest;
    });

  const currentWidth = isSidebarCollapsed ? COLLAPSED_WIDTH : sidebarWidth;

  return (
    <>
      {/* 移动端遮罩层 */}
      {isMobile && !isSidebarCollapsed && (
        <div
          onClick={() => onCollapse(true)}
          style={{
            position: "fixed",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: "rgba(0,0,0,0.45)",
            zIndex: 999,
          }}
        />
      )}
      <div
        ref={wrapperRef}
        style={{
          position: "fixed",
          left: 0,
          top: 64,
          height: "calc(100vh - 64px)",
          width: isMobile ? 280 : currentWidth,
          zIndex: isMobile ? 1000 : 10,
          background: "#F5FAFF",
          overflow: "hidden",
          transition: isMobile
            ? "transform 0.3s ease"
            : (isSidebarCollapsed ? "width 0.2s" : "none"),
          transform: isMobile
            ? (isSidebarCollapsed ? "translateX(-100%)" : "translateX(0)")
            : "none",
        }}
      >
        <div
          style={{
            width: "100%",
            height: "100%",
            overflowY: "auto",
            overflowX: "hidden",
            boxSizing: "border-box",
            paddingTop: 36,
            paddingLeft: isSidebarCollapsed ? 0 : 20,
            paddingRight: isSidebarCollapsed ? 0 : 20,
          }}
        >
          <Button
            type="text"
            icon={isSidebarCollapsed ? <MenuUnfoldIcon /> : <MenuFoldIcon />}
            onClick={() => onCollapse(!isSidebarCollapsed)}
            style={{
              position: "absolute",
              top: 10,
              zIndex: 11,
              fontSize: "18px",
              ...(isSidebarCollapsed
                ? { left: "50%", transform: "translateX(-50%)" }
                : { right: 10 }),
            }}
          />

          {isSidebarCollapsed ? (
            <SidebarCollapsedView
              onNewChat={handleNewChat}
              onChatWithKB={handleChatWithKB}
              onWithReport={handleWithReport}
              hasReportAccess={!!reportAccessData?.hasAccess}
              knowledgeBaseStatus={knowledgeBaseStatus}
            />
          ) : (
            <SidebarExpandedView
              directModelConversations={directModelConversations}
              knowledgeBases={knowledgeBases}
              selectedConversationId={selectedConversationId}
              selectedKnowledgeBase={selectedKnowledgeBase}
              onNewChat={handleNewChat}
              onChatWithKB={handleChatWithKB}
              onWithReport={handleWithReport}
              hasReportAccess={!!reportAccessData?.hasAccess}
              knowledgeBaseStatus={knowledgeBaseStatus}
              onConversationChange={onConversationChange}
              onKnowledgeBaseChange={onKnowledgeBaseChange}
              onRenameConversation={onRenameConversation}
              onDeleteConversation={onDeleteConversation}
              onDirectModelConversationClick={handleDirectModelConversationClick}
              onListItemClick={handleListItemClick}
              onViewDetails={handleViewDetails}
              onClearAllDirectModel={handleClearAllDirectModelConversations}
              onClearAllAgent={handleClearAllAgentConversations}
              onDeleteAgentConversations={handleDeleteUserConversationsInKnowledgeBase}
              onShowLLMHistory={() => setModalVisible("llmHistory")}
              onShowAgentHistory={() => setModalVisible("agentHistory")}
              loadingMap={loadingMap}
            />
          )}
        </div>

        {/* 拖拽手柄 */}
        {!isSidebarCollapsed && (
          <div
            onMouseDown={handleResizeMouseDown}
            style={{
              position: "absolute",
              top: 0,
              right: 0,
              width: 4,
              height: "100%",
              cursor: "col-resize",
              backgroundColor: "transparent",
              transition: "background-color 0.2s",
              zIndex: 12,
            }}
            onMouseEnter={(e) => {
              (e.currentTarget as HTMLDivElement).style.backgroundColor = "#1890ff";
            }}
            onMouseLeave={(e) => {
              if (!isResizing.current) {
                (e.currentTarget as HTMLDivElement).style.backgroundColor = "transparent";
              }
            }}
          />
        )}
      </div>

      {isConversationSidebarVisible && selectedKnowledgeBaseData && headerVisible && (
        <KnowledgeBaseHeader
          knowledgeBaseName={selectedKnowledgeBaseData.name}
          onViewDetails={() => handleViewDetails(selectedKnowledgeBaseData)}
          knowledgeBaseCover={selectedKnowledgeBaseData.coverImage || default_agent_jpg}
          isSidebarCollapsed={isSidebarCollapsed}
          sidebarWidth={sidebarWidth}
        />
      )}

      <AgentDetailModal
        visible={modalVisible === "agentDetail"}
        agent={knowledgeBaseDetail?.data?.[0] ? {
          id: knowledgeBaseDetail.data[0].id,
          name: knowledgeBaseDetail.data[0].name,
          description: knowledgeBaseDetail.data[0].description,
          coverImage: knowledgeBaseDetail.data[0].coverImage,
          createTime: knowledgeBaseDetail.data[0].createTime ?? new Date(),
          creator: {
            name: knowledgeBaseDetail.data[0].creator.name,
            department: knowledgeBaseDetail.data[0].creator.department,
          },
          isPublished: knowledgeBaseDetail.data[0].isPublished,
          llmId: knowledgeBaseDetail.data[0].llmId,
        } : null}
        conversationCount={conversationCount}
        onClose={() => {
          setModalVisible(null);
          setActiveKnowledgeBaseId(null);
        }}
        onStartChat={(id) => {
          handleKnowledgeBaseClick(id);
          onConversationChange(null);
          setModalVisible(null);
        }}
      />

      <LLMHistoryModal
        open={modalVisible === "llmHistory"}
        onClose={() => setModalVisible(null)}
        directModelConversations={directModelConversations}
        directModelConversationsRefetch={directModelConversationsRefetch}
        onRenameConversation={onRenameConversation}
        onDeleteConversation={onDeleteConversation}
        handleDirectModelConversationClick={handleDirectModelConversationClick}
        loadingMap={loadingMap} // 传递给历史弹窗
      />

      <AgentHistoryModal
        open={modalVisible === "agentHistory"}
        onCancel={() => setModalVisible(null)}
        allDisplayKnowledgeBases={allDisplayKnowledgeBases}
        handleListItemClick={handleListItemClick}
        handleAgentConversationClick={handleAgentConversationClick}
        handleDeleteUserConversationsInKnowledgeBase={handleDeleteUserConversationsInKnowledgeBase}
        onRenameConversation={onRenameConversation}
        onDeleteConversation={onDeleteConversation}
        loadingMap={loadingMap} // 传递给历史弹窗
      />

      {isConversationSidebarVisible && selectedKnowledgeBase !== null && (
        <ConversationSidebar
          knowledgeBase={selectedKnowledgeBaseData}
          selectedConversationId={selectedConversationId}
          onConversationChange={onConversationChange}
          onNewConversation={onNewConversation}
          onRenameConversation={onRenameConversation}
          onDeleteConversation={onDeleteConversation}
          headerVisible={headerVisible}
          isSidebarCollapsed={isSidebarCollapsed}
          sidebarWidth={sidebarWidth}
          loadingMap={loadingMap} // 传递给会话侧边栏
        />
      )}
    </>
  );
});

export default KnowledgeBaseSidebar;
